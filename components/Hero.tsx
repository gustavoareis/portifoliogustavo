'use client'

import Link from 'next/link'
import { motion, type Variants } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import AsciiBackground from './AsciiBackground'
import { useTypewriter } from '@/hooks/useTypewriter'
import { EASE_OUT } from '@/lib/motion'

const PHRASES = [
  'Full-stack web developer.',
  'Digital wizard.',
  'Crafting code and automating the future.',
]

const stagger: Variants = {
  animate: { transition: { staggerChildren: 0.1 } },
}

const fadeUp: Variants = {
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT } },
}

/** Isolado para que só esta linha renderize a cada letra, e não o Hero inteiro. */
function TypedLine() {
  const typed = useTypewriter(PHRASES)
  return (
    <>
      {typed}
      <span className="typewriter-cursor" aria-hidden="true">|</span>
    </>
  )
}

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center pt-20 pb-12 md:pt-24 md:pb-16 overflow-hidden">
      <div className="absolute inset-0 hidden md:block" aria-hidden="true">
        <AsciiBackground />
      </div>

      <div className="container-page">
        <motion.div variants={stagger} initial="initial" animate="animate">
          <motion.h1 variants={fadeUp} className="text-display mb-6">
            Gustavo
            <br />
            <span className="text-highlight">Reis</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="text-subheading font-light max-w-2xl mb-10 text-muted"
            aria-live="polite"
            aria-atomic="true"
          >
            <TypedLine />
          </motion.p>

          <motion.div variants={fadeUp}>
            <Link href="/portfolio" className="btn-primary">
              Ver projetos <ArrowRight size={16} />
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
