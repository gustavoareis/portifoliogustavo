import { Github, Instagram, type LucideIcon } from 'lucide-react'

export const SITE = {
  name: 'Gustavo Reis',
  role: 'Desenvolvedor Web Full Stack',
  description:
    'Portfolio de Gustavo Reis, Desenvolvedor Web Full Stack com foco em interfaces modernas, performance e experiências digitais de alto impacto.',
  url: 'https://portifoliogustavo-six.vercel.app',
  email: 'gustavoalreisz@gmail.com',
  location: 'Fortaleza, Ceará, Brasil',
}

export const NAV_LINKS = [
  { href: '/', label: 'Início' },
  { href: '/portfolio', label: 'Portfólio' },
  { href: '/contact', label: 'Contato' },
]

interface Social {
  icon: LucideIcon
  label: string
  handle: string
  href: string
}

export const SOCIALS: Social[] = [
  { icon: Instagram, label: 'Instagram', handle: '@gustavoreisz_', href: 'https://instagram.com/gustavoreisz_' },
  { icon: Github, label: 'GitHub', handle: 'gustavoareis', href: 'https://github.com/gustavoareis' },
]
