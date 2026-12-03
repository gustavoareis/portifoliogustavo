import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProjectDetail from './ProjectDetail'
import { getProjectBySlug, projects } from '@/lib/projects'

interface Props {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProjectBySlug((await params).slug)
  if (!project) return {}

  return {
    title: `${project.title} — ${project.category}`,
    description: project.tagline,
    openGraph: { images: [project.cover] },
  }
}

export default async function ProjectPage({ params }: Props) {
  const project = getProjectBySlug((await params).slug)
  if (!project) notFound()

  return <ProjectDetail project={project} />
}
