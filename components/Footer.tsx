import Link from 'next/link'
import { Mail } from 'lucide-react'
import Logo from './Logo'
import { NAV_LINKS, SITE, SOCIALS } from '@/lib/site'

const footerLinks = NAV_LINKS.filter(({ href }) => href !== '/')
const footerSocials = [...SOCIALS, { icon: Mail, label: 'Email', href: `mailto:${SITE.email}` }]

export default function Footer() {
  return (
    <footer className="border-t">
      <div className="container-page py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <Logo />
            <p className="text-meta mt-1">{SITE.role}</p>
          </div>

          <nav className="flex gap-6" aria-label="Rodapé">
            {footerLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-sm text-muted transition-colors duration-200 hover:text-accent"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {footerSocials.map(({ icon: Icon, href, label }) => (
              <a
                key={href}
                href={href}
                {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
                aria-label={label}
                className="w-9 h-9 rounded-full flex items-center justify-center bg-secondary border text-muted transition-colors duration-200 hover:text-accent hover:border-accent"
              >
                <Icon size={15} />
              </a>
            ))}
          </div>
        </div>

        <div className="divider my-8" />

        <p className="text-meta">
          © {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
