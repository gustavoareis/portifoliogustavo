import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import Hero from '@/components/Hero'
import ParticleField from '@/components/ParticleField'
import ProjectCard from '@/components/ProjectCard'
import SectionLabel from '@/components/SectionLabel'
import { getFeaturedProjects } from '@/lib/projects'

export default function HomePage() {
  const featured = getFeaturedProjects()

  return (
    <>
      <Hero />

      <section className="section">
        <div className="container-page">
          <AnimatedSection className="flex flex-wrap items-end justify-between gap-4 mb-10 md:mb-12">
            <div>
              <SectionLabel className="mb-6">Projetos selecionados</SectionLabel>
              <h2 className="text-heading">Trabalho recente</h2>
            </div>
            <Link
              href="/portfolio"
              className="flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-accent"
            >
              Ver todos <ArrowUpRight size={16} />
            </Link>
          </AnimatedSection>

          <div className="grid md:grid-cols-3 gap-6">
            {featured.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="section pt-0 md:pt-0">
        <div className="container-page">
          <AnimatedSection className="border-t pt-16 md:pt-24">
            <div className="relative overflow-hidden rounded-2xl py-32 md:py-48 text-center">
              <ParticleField className="[mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_100%)]" />
              <div className="relative">
                <p className="text-meta mb-6">Pronto para começar?</p>
                <h2 className="text-heading max-w-2xl mx-auto mb-10">Vamos construir algo incrível juntos</h2>
                <Link href="/contact" className="btn-primary">
                  Iniciar conversa <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  )
}
