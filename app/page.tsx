import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import Hero from '@/components/Hero'
import ProjectCard from '@/components/ProjectCard'
import SectionLabel from '@/components/SectionLabel'
import { getFeaturedProjects } from '@/lib/projects'

export default function HomePage() {
  const featured = getFeaturedProjects()

  return (
    <>
      <Hero />

      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <AnimatedSection className="flex items-end justify-between mb-10 md:mb-12 flex-wrap gap-4">
            <div>
              <SectionLabel className="mb-4">Projetos selecionados</SectionLabel>
              <h2 className="text-heading">Trabalho recente</h2>
            </div>
            <Link
              href="/portfolio"
              className="flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-accent"
            >
              Ver todos <ArrowUpRight size={16} />
            </Link>
          </AnimatedSection>

          <div className="grid md:grid-cols-3 gap-5">
            {featured.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <AnimatedSection className="p-8 sm:p-12 md:p-16 text-center">
            <p className="text-sm font-medium uppercase tracking-widest mb-6 opacity-70 text-muted">
              Pronto para começar?
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-6xl font-light leading-[1.05] mb-8 max-w-2xl mx-auto">
              Vamos construir algo incrível juntos
            </h2>
            <Link href="/contact" className="btn-primary">
              Iniciar conversa <ArrowRight size={16} />
            </Link>
          </AnimatedSection>
        </div>
      </section>
    </>
  )
}
