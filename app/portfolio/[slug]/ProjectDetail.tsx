'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, ExternalLink, Github, Lock } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import SectionLabel from '@/components/SectionLabel'
import type { Project } from '@/lib/projects'

function ProjectLinks({ links }: { links: Project['links'] }) {
  const items = [
    links.github && { href: links.github, label: 'GitHub', icon: <Github size={15} />, primary: false },
    links.repo && { href: links.repo, label: 'Codebase', icon: <Github size={15} />, primary: false },
    links.live && { href: links.live, label: 'Ver projeto', icon: <ExternalLink size={15} />, primary: true },
  ].filter((item) => !!item)

  if (items.length === 0) return null

  return (
    <div className="flex flex-wrap gap-3 mt-8">
      {items.map(({ href, label, icon, primary }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${primary ? 'btn-primary' : 'btn-outline'} btn-sm`}
        >
          {primary ? <>{label} {icon}</> : <>{icon} {label}</>}
        </a>
      ))}
    </div>
  )
}

export default function ProjectDetail({ project }: { project: Project }) {
  return (
    <div className="page">
      <div className="container-page">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-2 mb-8 text-sm text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft size={15} /> Voltar ao portfólio
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative aspect-[4/3] sm:aspect-[2/1] rounded-2xl overflow-hidden bg-secondary mb-6"
        >
          <Image
            src={project.cover}
            alt={project.title}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 1200px) 100vw, 1200px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent to-60%" />
          <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
            <p className="text-meta mb-2 text-white/75">{project.category}</p>
            <h1 className="font-display font-light text-white text-[clamp(2.5rem,6vw,5rem)] leading-none tracking-[-0.03em]">
              {project.title}
            </h1>
          </div>
        </motion.div>

        <AnimatedSection className="grid md:grid-cols-3 gap-6 mb-6">
          <div className="panel md:col-span-2">
            <SectionLabel className="mb-6">Sobre o projeto</SectionLabel>
            <p className="max-w-prose text-base leading-relaxed text-muted">{project.description}</p>

            <ProjectLinks links={project.links} />

            {project.privateRepo && (
              <p className="flex items-center gap-2 mt-6 text-meta">
                <Lock size={14} /> Código-fonte em repositório privado do cliente
              </p>
            )}
          </div>

          <div className="panel">
            <SectionLabel className="mb-6">Tecnologias</SectionLabel>
            <div className="flex flex-wrap gap-2">
              {project.tools.map((tool) => (
                <span key={tool} className="tag-chip">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="panel">
          <SectionLabel className="mb-6">Funcionalidades</SectionLabel>
          <ul className="grid md:grid-cols-2 gap-x-12 gap-y-4">
            {project.features.map((feature, i) => (
              <motion.li
                key={feature}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex gap-4 text-base leading-relaxed text-muted"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-highlight shrink-0 mt-[0.65em]" aria-hidden="true" />
                {feature}
              </motion.li>
            ))}
          </ul>
        </AnimatedSection>

        {project.gallery.length > 1 && (
          <AnimatedSection className="mt-16 md:mt-24">
            <SectionLabel className="mb-6">Galeria</SectionLabel>
            <div className="grid md:grid-cols-2 gap-6">
              {project.gallery.map((src, i) => (
                <div
                  key={src}
                  className={`relative overflow-hidden rounded-2xl aspect-video bg-secondary ${i === 0 ? 'md:col-span-2' : ''}`}
                >
                  <Image
                    src={src}
                    alt={`${project.title}, imagem ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes={i === 0 ? '(max-width: 1200px) 100vw, 1200px' : '(max-width: 768px) 100vw, 50vw'}
                  />
                </div>
              ))}
            </div>
          </AnimatedSection>
        )}

        <AnimatedSection className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-16 md:mt-24 pt-8 md:pt-12 border-t">
          <Link href="/portfolio" className="btn-outline justify-center">
            <ArrowLeft size={16} /> Todos os projetos
          </Link>
          <Link href="/contact" className="btn-primary justify-center">
            Iniciar um projeto <ArrowUpRight size={16} />
          </Link>
        </AnimatedSection>
      </div>
    </div>
  )
}
