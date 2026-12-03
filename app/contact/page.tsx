import type { Metadata } from 'next'
import { Mail, MapPin, type LucideIcon } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import ContactForm from '@/components/ContactForm'
import { SITE, SOCIALS } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contato',
  description: 'Entre em contato para projetos, parcerias ou consultoria em desenvolvimento web.',
}

export default function ContactPage() {
  return (
    <div className="page">
      <div className="container-page relative">
        <div className="blob w-80 h-80 -left-[5%] -top-[20%]" aria-hidden="true" />
        <AnimatedSection className="page-header">
          <h1 className="text-heading mb-4">Vamos trabalhar juntos</h1>
          <p className="text-base leading-relaxed text-muted">
            Seja para um projeto novo, uma parceria ou apenas para trocar uma ideia, estou disponível. Respondo em
            até 24 horas.
          </p>
        </AnimatedSection>

        <div className="grid lg:grid-cols-[1fr_380px] gap-6 lg:gap-12 items-start">
          <AnimatedSection>
            <ContactForm />
          </AnimatedSection>

          <AnimatedSection delay={0.15} className="flex flex-col gap-6">
            <InfoCard title="Informações">
              <div className="flex flex-col gap-4">
                <InfoItem icon={Mail} label="Email">
                  <a href={`mailto:${SITE.email}`} className="transition-colors hover:text-accent">
                    {SITE.email}
                  </a>
                </InfoItem>
                <InfoItem icon={MapPin} label="Localização">
                  {SITE.location}
                </InfoItem>
              </div>
            </InfoCard>

            <InfoCard title="Redes sociais">
              <div className="flex flex-col gap-3">
                {SOCIALS.map(({ icon: Icon, label, handle, href }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-secondary border transition-colors hover:border-accent"
                  >
                    <IconBadge icon={Icon} />
                    <div className="flex-1 min-w-0">
                      <p className="text-meta">{label}</p>
                      <p className="text-sm font-medium truncate">{handle}</p>
                    </div>
                  </a>
                ))}
              </div>
            </InfoCard>
          </AnimatedSection>
        </div>
      </div>
    </div>
  )
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel">
      <h2 className="font-display text-xl font-medium mb-5">{title}</h2>
      {children}
    </div>
  )
}

function InfoItem({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <IconBadge icon={Icon} />
      <div className="min-w-0">
        <p className="text-meta">{label}</p>
        <div className="text-sm font-medium">{children}</div>
      </div>
    </div>
  )
}

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-secondary border text-accent">
      <Icon size={15} />
    </span>
  )
}
