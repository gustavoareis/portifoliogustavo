import type { Metadata } from 'next'
import { Mail, MapPin, type LucideIcon } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import ContactForm from '@/components/ContactForm'
import SectionLabel from '@/components/SectionLabel'
import { SITE, SOCIALS } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contato',
  description: 'Entre em contato para projetos, parcerias ou consultoria em desenvolvimento web.',
}

export default function ContactPage() {
  return (
    <div className="pt-28">
      <section className="py-12 md:py-16 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 relative">
          <div className="blob w-80 h-80 -left-[5%] -top-[20%]" aria-hidden="true" />
          <AnimatedSection className="max-w-2xl">
            <SectionLabel className="mb-6">Contato</SectionLabel>
            <h1 className="text-heading mb-4">
              Vamos trabalhar <em className="not-italic text-accent">juntos</em>
            </h1>
            <p className="text-base leading-relaxed text-muted">
              Seja para um projeto novo, uma parceria ou apenas para trocar uma ideia — estou disponível. Respondo
              em até 24 horas.
            </p>
          </AnimatedSection>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-[1fr_400px] gap-8 lg:gap-12">
          <AnimatedSection>
            <ContactForm />
          </AnimatedSection>

          <AnimatedSection delay={0.15} className="space-y-6">
            <InfoCard title="Informações">
              <div className="space-y-4">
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
              <div className="space-y-3">
                {SOCIALS.map(({ icon: Icon, label, handle, href }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg bg-secondary border transition-all hover:scale-[1.02]"
                  >
                    <Icon size={16} className="text-accent" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs uppercase tracking-widest text-muted">{label}</p>
                      <p className="text-sm font-medium truncate">{handle}</p>
                    </div>
                  </a>
                ))}
              </div>
            </InfoCard>
          </AnimatedSection>
        </div>
      </section>
    </div>
  )
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-6 rounded-xl bg-card border">
      <h2 className="font-display text-lg font-medium mb-5">{title}</h2>
      {children}
    </div>
  )
}

function InfoItem({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-secondary border">
        <Icon size={14} className="text-accent" />
      </div>
      <div>
        <p className="text-xs uppercase tracking-widest mb-0.5 text-muted">{label}</p>
        <div className="text-sm font-medium">{children}</div>
      </div>
    </div>
  )
}
