'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Send } from 'lucide-react'
import { CONTACT_LIMITS, CONTACT_SUBJECTS, type ContactPayload } from '@/lib/contact'

type FormFields = Omit<ContactPayload, 'startedAt'>
type Status = 'idle' | 'sending' | 'sent' | 'error'

const EMPTY_FORM: FormFields = { name: '', email: '', subject: '', message: '', website: '' }
const DEFAULT_ERROR = 'Não foi possível enviar agora.'

export default function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const startedAt = useRef(0)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : DEFAULT_ERROR)
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="panel py-12 md:py-16 text-center"
        role="status"
      >
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 bg-accent">
          <Send size={24} className="text-background" />
        </div>
        <h2 className="text-subheading mb-3">Mensagem enviada!</h2>
        <p className="text-base text-muted">Obrigado pelo contato. Retorno em breve.</p>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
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

      <div className="grid sm:grid-cols-2 gap-6">
        <Field label="Nome" htmlFor="contact-name" required>
          <input
            id="contact-name"
            type="text"
            name="name"
            required
            maxLength={CONTACT_LIMITS.name}
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Seu nome"
            className="input-field"
          />
        </Field>
        <Field label="Email" htmlFor="contact-email" required>
          <input
            id="contact-email"
            type="email"
            name="email"
            required
            maxLength={CONTACT_LIMITS.email}
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            placeholder="seu@email.com"
            className="input-field"
          />
        </Field>
      </div>

      <Field label="Assunto" htmlFor="contact-subject">
        <select
          id="contact-subject"
          name="subject"
          value={form.subject}
          onChange={handleChange}
          className="input-field"
        >
          <option value="">Selecione um assunto</option>
          {CONTACT_SUBJECTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Mensagem" htmlFor="contact-message" required>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          maxLength={CONTACT_LIMITS.message}
          value={form.message}
          onChange={handleChange}
          placeholder="Conte sobre seu projeto, objetivo e prazo..."
          className="input-field resize-none"
        />
      </Field>

      <button type="submit" disabled={status === 'sending'} className="btn-primary w-full justify-center">
        {status === 'sending' ? (
          <>
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-4 h-4 border-2 border-current border-t-transparent rounded-full inline-block"
            />
            Enviando...
          </>
        ) : (
          <>
            Enviar mensagem <Send size={15} />
          </>
        )}
      </button>

      {status === 'error' && (
        <p className="text-sm text-foreground" role="alert">
          {errorMessage} Tente novamente ou envie um email direto.
        </p>
      )}
    </form>
  )
}

interface FieldProps {
  label: string
  htmlFor: string
  required?: boolean
  children: React.ReactNode
}

function Field({ label, htmlFor, required, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium mb-2">
        {label}
        {required && ' *'}
      </label>
      {children}
    </div>
  )
}
