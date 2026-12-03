'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // O tema só é conhecido no cliente; evita divergência de hidratação.
  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="w-9 h-9" />

  const isDark = resolvedTheme === 'dark'

  const toggleTheme = () => {
    const switchTheme = () => setTheme(isDark ? 'light' : 'dark')
    if (document.startViewTransition) document.startViewTransition(switchTheme)
    else switchTheme()
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="w-9 h-9 rounded-full flex items-center justify-center bg-secondary border text-muted transition-colors duration-200 hover:text-accent hover:border-accent"
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
    >
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  )
}
