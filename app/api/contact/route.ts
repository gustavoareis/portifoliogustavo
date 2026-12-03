import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { CONTACT_LIMITS, MIN_FILL_TIME_MS, getSubjectLabel } from '@/lib/contact'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DEFAULT_FROM = 'Portfolio <onboarding@resend.dev>'

// Rate limit em memória, por instância do servidor. Em serverless (Vercel) cada
// instância tem sua própria contagem, mas ainda barra rajadas de envios.
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT_MAX = 5
const RATE_LIMIT_MAX_KEYS = 1000
const hits = new Map<string, number[]>()

interface ContactMessage {
  name: string
  email: string
  subject?: string
  message: string
}

type ValidationResult = { ok: true; data: ContactMessage } | { ok: false; error: string }

const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY
    const toEmail = process.env.CONTACT_TO_EMAIL

    if (!apiKey || !toEmail) {
      console.error('Contact route: RESEND_API_KEY ou CONTACT_TO_EMAIL não configurados.')
      return jsonError('Serviço de email não configurado.', 500)
    }

    if (isRateLimited(getClientIp(request))) {
      return jsonError('Muitas mensagens enviadas. Aguarde alguns minutos.', 429)
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return jsonError('Requisição inválida.', 400)
    }

    // Bots: responde "ok" sem enviar, para não dar pistas de que foram barrados.
    if (isLikelyBot(body)) {
      return NextResponse.json({ ok: true })
    }

    const result = validate(body)
    if (!result.ok) {
      return jsonError(result.error, 400)
    }

    const { error } = await new Resend(apiKey).emails.send({
      from: process.env.CONTACT_FROM_EMAIL ?? DEFAULT_FROM,
      to: toEmail,
      replyTo: result.data.email,
      subject: result.data.subject ? `Contato portfólio: ${result.data.subject}` : 'Novo contato pelo portfólio',
      html: renderEmail(result.data),
    })

    if (error) {
      console.error('Resend error:', error)
      return jsonError('Não foi possível enviar a mensagem.', 500)
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Contact route error:', error)
    return jsonError('Não foi possível processar a mensagem.', 500)
  }
}

function isLikelyBot(body: Record<string, unknown>) {
  const startedAt = Number(body.startedAt)
  const filledTooFast = !Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_TIME_MS
  return Boolean(body.website) || filledTooFast
}

function validate(body: Record<string, unknown>): ValidationResult {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const name = text(body.name)
  const email = text(body.email)
  const message = text(body.message)
  const subjectValue = text(body.subject)

  if (!name || !email || !message) {
    return { ok: false, error: 'Campos obrigatórios ausentes.' }
  }
  if (
    name.length > CONTACT_LIMITS.name ||
    email.length > CONTACT_LIMITS.email ||
    message.length > CONTACT_LIMITS.message
  ) {
    return { ok: false, error: 'Algum campo excede o tamanho máximo.' }
  }
  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Email inválido.' }
  }

  const subject = subjectValue ? getSubjectLabel(subjectValue) : undefined
  if (subjectValue && !subject) {
    return { ok: false, error: 'Assunto inválido.' }
  }

  return { ok: true, data: { name, email, subject, message } }
}

function isRateLimited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS)
  const limited = recent.length >= RATE_LIMIT_MAX

  if (!limited) recent.push(now)
  hits.set(ip, recent)

  if (hits.size > RATE_LIMIT_MAX_KEYS) {
    for (const [key, times] of hits) {
      if (times.every((time) => now - time >= RATE_LIMIT_WINDOW_MS)) hits.delete(key)
    }
  }

  return limited
}

function getClientIp(request: Request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

function renderEmail({ name, email, subject, message }: ContactMessage) {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
      <h2>Novo contato pelo portfólio</h2>
      <p><strong>Nome:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Assunto:</strong> ${escapeHtml(subject ?? 'Não informado')}</p>
      <hr />
      <p>${escapeHtml(message).replace(/\n/g, '<br />')}</p>
    </div>
  `
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
