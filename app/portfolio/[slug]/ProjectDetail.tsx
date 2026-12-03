'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, ExternalLink, Github, Lock } from 'lucide-react'
import AnimatedSection from '@/components/AnimatedSection'
import SectionLabel from '@/components/SectionLabel'
import type { Project } from '@/lib/projects'

const linkClass = 'inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg transition-colors'

function ProjectLinks({ links }: { links: Project['links'] }) {
  const items = [
    links.github && { href: links.github, label: 'GitHub', icon: <Github size={15} />, primary: false },
    links.repo && { href: links.repo, label: 'Codebase', icon: <Github size={15} />, primary: false },
    links.live && { href: links.live, label: 'Ver projeto', icon: <ExternalLink size={15} />, primary: true },
  ].filter((item) => !!item)

  if (items.length === 0) return null

  return (
    <div className="flex flex-wrap gap-3 mt-6">
      {items.map(({ href, label, icon, primary }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${linkClass} ${primary ? 'bg-accent text-background' : 'bg-secondary text-foreground border'}`}
        >
          {primary ? <>{label} {icon}</> : <>{icon} {label}</>}
        </a>
      ))}
    </div>
  )
}

export default function ProjectDetail({ project }: { project: Project }) {
  return (
    <div className="pt-24">
      <div className="max-w-6xl mx-auto px-6 py-6">
        <Link
          href="/portfolio"
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-accent"
        >
          <ArrowLeft size={15} /> Voltar ao portfólio
        </Link>
      </div>

      <section className="max-w-6xl mx-auto px-6 mb-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative aspect-[16/8] rounded-2xl overflow-hidden bg-secondary"
        >
          <Image
            src={project.cover}
            alt={project.title}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 1200px) 100vw, 1200px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent to-60%" />
          <div className="absolute bottom-8 left-8 right-8">
            <p className="text-xs font-medium uppercase tracking-widest mb-2 text-white/70">{project.category}</p>
            <h1 className="font-display font-light text-white text-[clamp(2.5rem,6vw,5rem)] leading-none tracking-[-0.03em]">
              {project.title}
            </h1>
          </div>
        </motion.div>
      </section>

      <div className="max-w-6xl mx-auto px-6">
        <AnimatedSection className="grid md:grid-cols-3 gap-5 mb-16">
          <div className="md:col-span-2 p-8 rounded-xl bg-card border">
            <SectionLabel className="mb-4">Sobre o projeto</SectionLabel>
            <p className="text-base leading-relaxed text-muted">{project.description}</p>

            <ProjectLinks links={project.links} />

            {project.privateRepo && (
              <p className="inline-flex items-center gap-2 text-sm mt-4 text-muted">
                <Lock size={14} /> Código-fonte em repositório privado do cliente
              </p>
            )}
          </div>

          <div className="p-8 rounded-xl bg-card border">
            <p className="text-xs uppercase tracking-widest mb-3 text-muted">Tecnologias</p>
            <div className="flex flex-wrap gap-1.5">
              {project.tools.map((tool) => (
                <span key={tool} className="tag-chip">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="mb-16 p-10 rounded-2xl bg-secondary border">
          <SectionLabel className="mb-8">Funcionalidades</SectionLabel>
          <ol className="space-y-4">
            {project.features.map((feature, i) => (
              <motion.li
                key={feature}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex items-start gap-5"
              >
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium shrink-0 mt-0.5 bg-card border text-accent">
                  {i + 1}
                </span>
                <p className="text-base leading-relaxed pt-0.5 text-muted">{feature}</p>
              </motion.li>
            ))}
          </ol>
        </AnimatedSection>

        {project.gallery.length > 1 && (
          <AnimatedSection className="mb-16">
            <SectionLabel className="mb-6">Galeria</SectionLabel>
            <div className="grid md:grid-cols-2 gap-5">
              {project.gallery.map((src, i) => (
                <div
                  key={src}
                  className={`relative overflow-hidden rounded-xl aspect-video bg-secondary ${i === 0 ? 'md:col-span-2' : ''}`}
                >
                  <Image
                    src={src}
                    alt={`${project.title} — imagem ${i + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>
              ))}
            </div>
          </AnimatedSection>
        )}

        <div className="divider mb-12" />
        <AnimatedSection className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-24">
          <Link href="/portfolio" className="btn-outline w-full sm:w-auto justify-center">
            <ArrowLeft size={16} /> Todos os projetos
          </Link>
          <Link href="/contact" className="btn-primary w-full sm:w-auto justify-center">
            Iniciar um projeto <ArrowUpRight size={16} />
          </Link>
        </AnimatedSection>
      </div>
    </div>
  )
}
