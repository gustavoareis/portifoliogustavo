'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import ProjectCard from './ProjectCard'
import type { Project } from '@/lib/projects'

const ALL = 'Todos'
const FILTERS = [ALL, 'Frontend', 'Backend', 'Flutter', 'Open Source']

function matchesFilter(project: Project, filter: string) {
  if (filter === ALL) return true
  const term = filter.toLowerCase()
  return (
    project.category.toLowerCase().includes(term) ||
    project.tools.some((tool) => tool.toLowerCase().includes(term))
  )
}

export default function PortfolioGrid({ projects }: { projects: Project[] }) {
  const [activeFilter, setActiveFilter] = useState(ALL)
  const filtered = projects.filter((project) => matchesFilter(project, activeFilter))

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="max-w-6xl mx-auto px-6"
      >
        <div className="flex flex-wrap gap-2 pb-12 border-b" role="group" aria-label="Filtrar projetos">
          {FILTERS.map((filter) => {
            const active = activeFilter === filter
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                aria-pressed={active}
                className={`px-5 py-2 rounded-full text-sm font-medium border transition-all duration-200 ${
                  active ? 'bg-accent text-background border-accent' : 'bg-secondary text-muted'
                }`}
              >
                {filter}
              </button>
            )
          })}
        </div>
      </motion.div>

      <section className="max-w-6xl mx-auto px-6 py-8 md:py-12 pb-16 md:pb-24">
        <p className="mb-6 text-sm text-muted">
          {filtered.length} {filtered.length === 1 ? 'projeto' : 'projetos'}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeFilter}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="grid md:grid-cols-2 gap-6"
          >
            {filtered.map((project, i) => (
              <ProjectCard key={project.slug} project={project} index={i} />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>
    </>
  )
}
