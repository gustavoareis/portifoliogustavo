// Compartilhado entre o formulário (cliente) e a rota /api/contact (servidor).

export const CONTACT_SUBJECTS = [
  { value: 'web', label: 'Desenvolvimento Web' },
  { value: 'fullstack', label: 'Projeto Full Stack' },
  { value: 'api', label: 'API / Backend' },
  { value: 'consultoria', label: 'Consultoria Técnica' },
  { value: 'outro', label: 'Outro' },
] as const

export const CONTACT_LIMITS = {
  name: 100,
  email: 254,
  message: 5000,
} as const

/** Envios mais rápidos que isso, contados desde a abertura da página, são tratados como bot. */
export const MIN_FILL_TIME_MS = 3000

export interface ContactPayload {
  name: string
  email: string
  subject: string
  message: string
  /** Honeypot: deve chegar vazio. */
  website: string
  /** Timestamp (ms) de quando o formulário foi exibido. */
  startedAt: number
}

export function getSubjectLabel(value: string): string | undefined {
  return CONTACT_SUBJECTS.find((subject) => subject.value === value)?.label
}
