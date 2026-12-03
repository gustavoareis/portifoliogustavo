import type { Metadata } from 'next'
import AnimatedSection from '@/components/AnimatedSection'
import PortfolioGrid from '@/components/PortfolioGrid'
import { projects } from '@/lib/projects'

export const metadata: Metadata = {
  title: 'Projetos',
  description: 'Projetos web, backend e mobile desenvolvidos por Gustavo Reis.',
}

export default function PortfolioPage() {
  return (
    <div className="pt-28">
      <section className="relative pt-12 md:pt-16 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 relative">
          <div className="blob w-72 h-72 -right-[5%] -top-[30%]" aria-hidden="true" />
          <AnimatedSection>
            <h1 className="text-heading mb-10">Projetos</h1>
          </AnimatedSection>
        </div>
      </section>

      <PortfolioGrid projects={projects} />
    </div>
  )
}
