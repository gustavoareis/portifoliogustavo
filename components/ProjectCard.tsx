'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import type { Project } from '@/lib/projects'
import { EASE_OUT } from '@/lib/motion'

const MAX_VISIBLE_TOOLS = 3

interface ProjectCardProps {
  project: Project
  index?: number
}

export default function ProjectCard({ project, index = 0 }: ProjectCardProps) {
  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: EASE_OUT }}
    >
      <Link href={`/portfolio/${project.slug}`} className="card-project flex flex-col h-full group">
        <div className="relative overflow-hidden aspect-[4/3] bg-secondary">
          <Image
            src={project.cover}
            alt={project.title}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <span className="flex items-center gap-2 text-white text-sm font-medium bg-white/10 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/20">
              Ver projeto <ArrowUpRight size={15} />
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 flex flex-col flex-1">
          <p className="text-xs font-medium uppercase tracking-widest mb-1.5 text-accent">{project.category}</p>
          <h3 className="font-display text-2xl font-light leading-tight mb-3 text-foreground">{project.title}</h3>
          <p className="text-sm leading-relaxed mb-4 line-clamp-2 text-muted">{project.tagline}</p>

          <div className="flex flex-wrap gap-1.5 mt-auto">
            {project.tools.slice(0, MAX_VISIBLE_TOOLS).map((tool) => (
              <span key={tool} className="tag-chip">
                {tool}
              </span>
            ))}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
