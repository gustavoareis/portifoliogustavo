'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Check, Send } from 'lucide-react'
import { CONTACT_LIMITS, CONTACT_SUBJECTS, type ContactPayload } from '@/lib/contact'

type FormFields = Omit<ContactPayload, 'startedAt'>
type Status = 'idle' | 'sending' | 'sent' | 'error'
type ValidatedField = 'name' | 'email' | 'message'
type FieldErrors = Partial<Record<ValidatedField, string>>

const EMPTY_FORM: FormFields = { name: '', email: '', subject: '', message: '', website: '' }
const DEFAULT_ERROR = 'Não foi possível enviar agora.'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const VALIDATED_FIELDS: ValidatedField[] = ['name', 'email', 'message']
const MESSAGE_MIN = 10

function validateField(name: ValidatedField, value: string): string | undefined {
  const trimmed = value.trim()
  switch (name) {
    case 'name':
      return trimmed ? undefined : 'Informe seu nome.'
    case 'email':
      if (!trimmed) return 'Informe um email para a resposta.'
      return EMAIL_REGEX.test(trimmed) ? undefined : 'Esse email parece incompleto. Confira o formato nome@dominio.com.'
    case 'message':
      if (!trimmed) return 'Escreva sua mensagem.'
      return trimmed.length < MESSAGE_MIN ? `Escreva pelo menos ${MESSAGE_MIN} caracteres.` : undefined
  }
}

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const startedAt = useRef(0)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    // Depois que um erro aparece, ele some assim que o campo fica válido.
    if (name in errors) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name as ValidatedField, value) }))
    }
  }

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    // Só valida no blur se a pessoa digitou algo; campo vazio é cobrado no envio.
    if (value.trim() || name in errors) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name as ValidatedField, value) }))
    }
  }

  const toggleSubject = (value: string) => {
    setForm((prev) => ({ ...prev, subject: prev.subject === value ? '' : value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const nextErrors: FieldErrors = {}
    for (const field of VALIDATED_FIELDS) {
      const error = validateField(field, form[field])
      if (error) nextErrors[field] = error
    }
    setErrors(nextErrors)

    const firstInvalid = VALIDATED_FIELDS.find((field) => nextErrors[field])
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setStatus('sending')
    setErrorMessage('')

    try {
      const payload: ContactPayload = { ...form, startedAt: startedAt.current }
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error ?? DEFAULT_ERROR)
      }

      setStatus('sent')
      setForm(EMPTY_FORM)
      setErrors({})
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : DEFAULT_ERROR)
      setStatus('error')
    }
  }

  const resetForm = () => {
    startedAt.current = Date.now()
    setStatus('idle')
  }

  if (status === 'sent') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel py-12 md:py-16 text-center"
        role="status"
      >
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-6 border text-highlight">
          <Check size={22} strokeWidth={1.75} />
        </div>
        <h2 className="text-subheading mb-3">Mensagem enviada</h2>
        <p className="text-base text-muted max-w-sm mx-auto mb-8">
          Recebi seu contato e respondo no email informado em até 24 horas.
        </p>
        <button type="button" onClick={resetForm} className="btn-outline btn-sm">
          Enviar outra mensagem
        </button>
      </motion.div>
    )
  }

  const messageLength = form.message.length
  const nearLimit = messageLength > CONTACT_LIMITS.message * 0.9

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="panel flex flex-col gap-7">
      {/* Honeypot: invisível para pessoas, bots costumam preencher */}
      <div aria-hidden="true" className="absolute -left-[10000px] w-px h-px overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={handleChange}
          />
        </label>
      </div>

      <fieldset>
        <legend className="field-label">
          Sobre o que você quer conversar? <span className="field-optional">opcional</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {CONTACT_SUBJECTS.map(({ value, label }) => {
            const checked = form.subject === value
            return (
              <label key={value} className="subject-chip" data-checked={checked || undefined}>
                <input
                  type="radio"
                  name="subject"
                  value={value}
                  checked={checked}
                  onChange={() => toggleSubject(value)}
                  onClick={() => checked && toggleSubject(value)}
                  className="sr-only"
                />
                <span className="subject-chip-check" aria-hidden="true">
                  <Check size={12} strokeWidth={2.5} />
                </span>
                {label}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-7">
        <Field label="Nome" htmlFor="contact-name" error={errors.name}>
          <input
            id="contact-name"
            type="text"
            name="name"
            maxLength={CONTACT_LIMITS.name}
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Como posso te chamar"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'contact-name-error' : undefined}
            className="input-field"
          />
        </Field>
        <Field label="Email" htmlFor="contact-email" error={errors.email}>
          <input
            id="contact-email"
            type="email"
            name="email"
            inputMode="email"
            maxLength={CONTACT_LIMITS.email}
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="voce@empresa.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'contact-email-error' : undefined}
            className="input-field"
          />
        </Field>
      </div>

      <Field
        label="Mensagem"
        htmlFor="contact-message"
        error={errors.message}
        hint="Objetivo, prazo e o que já existe hoje me ajudam a responder com mais precisão."
        aside={
          <span className={`text-meta tabular-nums ${nearLimit ? 'text-foreground' : ''}`} aria-live="polite">
            {messageLength > 0 && `${messageLength.toLocaleString('pt-BR')} / ${CONTACT_LIMITS.message.toLocaleString('pt-BR')}`}
          </span>
        }
      >
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          maxLength={CONTACT_LIMITS.message}
          value={form.message}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Ex.: preciso de um site institucional com blog, para lançar em março."
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : 'contact-message-hint'}
          className="input-field resize-y min-h-[9rem]"
        />
      </Field>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <p className="text-meta">Respondo em até 24 horas, no email informado.</p>
        <button
          type="submit"
          disabled={status === 'sending'}
          className="btn-primary justify-center disabled:opacity-70 disabled:pointer-events-none"
        >
          {status === 'sending' ? (
            <>
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full inline-block animate-spin" />
              Enviando
            </>
          ) : (
            <>
              Enviar mensagem <Send size={15} />
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="form-alert" role="alert">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <p>
                {errorMessage} Tente de novo em instantes ou escreva direto para o email ao lado.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  )
}

interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  aside?: React.ReactNode
  children: React.ReactNode
}

function Field({ label, htmlFor, error, hint, aside, children }: FieldProps) {
  return (
    <div className="field" data-invalid={error ? true : undefined}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={htmlFor} className="field-label">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="text-meta mt-2">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
