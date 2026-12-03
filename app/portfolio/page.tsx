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
    <div className="page">
      <div className="container-page relative">
        <div className="blob w-72 h-72 -right-[5%] -top-[30%]" aria-hidden="true" />
        <AnimatedSection className="page-header">
          <h1 className="text-heading">Projetos</h1>
        </AnimatedSection>

        <PortfolioGrid projects={projects} />
      </div>
    </div>
  )
}
