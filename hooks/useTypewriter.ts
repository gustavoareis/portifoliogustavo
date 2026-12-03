'use client'

import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

interface TypewriterOptions {
  typingMs?: number
  deletingMs?: number
  pauseMs?: number
}

/** Digita e apaga cada frase em sequência, em loop. */
export function useTypewriter(
  phrases: readonly string[],
  { typingMs = 60, deletingMs = 35, pauseMs = 1800 }: TypewriterOptions = {}
) {
  const reducedMotion = useReducedMotion()
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const current = phrases[phraseIndex]

  useEffect(() => {
    if (reducedMotion) return

    const fullyTyped = charIndex === current.length
    const fullyDeleted = charIndex === 0

    const step = () => {
      if (!deleting && fullyTyped) {
        setDeleting(true)
      } else if (deleting && fullyDeleted) {
        setDeleting(false)
        setPhraseIndex((i) => (i + 1) % phrases.length)
      } else {
        setCharIndex((i) => i + (deleting ? -1 : 1))
      }
    }

    const delay = deleting ? deletingMs : fullyTyped ? pauseMs : typingMs
    const timeout = setTimeout(step, delay)
    return () => clearTimeout(timeout)
  }, [reducedMotion, charIndex, deleting, current, phrases.length, typingMs, deletingMs, pauseMs])

  return reducedMotion ? phrases[phrases.length - 1] : current.slice(0, charIndex)
}
