'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'

interface Option {
  value: string
  label: string
}

interface SubjectSelectProps {
  id: string
  labelId: string
  options: readonly Option[]
  value: string
  placeholder: string
  onChange: (value: string) => void
}

/**
 * Lista suspensa no padrão "select-only combobox" da WAI-ARIA:
 * setas, Home/End, Enter/Espaço, Esc, Tab e busca por letra funcionam como no select nativo.
 */
export default function SubjectSelect({ id, labelId, options, value, placeholder, onChange }: SubjectSelectProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const typeahead = useRef({ text: '', timer: 0 })
  const listId = useId()

  const selectedIndex = options.findIndex((option) => option.value === value)
  const selected = options[selectedIndex]
  const optionId = (index: number) => `${listId}-option-${index}`

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    listRef.current?.querySelector(`#${CSS.escape(optionId(activeIndex))}`)?.scrollIntoView({ block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex])

  const openList = (index = selectedIndex >= 0 ? selectedIndex : 0) => {
    setActiveIndex(index)
    setOpen(true)
  }

  const choose = (index: number) => {
    onChange(options[index].value)
    setOpen(false)
  }

  const findByLetter = (key: string) => {
    window.clearTimeout(typeahead.current.timer)
    typeahead.current.text += key.toLowerCase()
    typeahead.current.timer = window.setTimeout(() => (typeahead.current.text = ''), 500)
    const start = open ? activeIndex : selectedIndex
    const ordered = [...options.slice(start + 1), ...options.slice(0, start + 1)]
    const match = ordered.find((option) => option.label.toLowerCase().startsWith(typeahead.current.text))
    return match ? options.indexOf(match) : -1
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const last = options.length - 1

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openList(e.key === 'ArrowUp' && selectedIndex < 0 ? last : undefined)
      } else if (e.key.length === 1 && /\S/.test(e.key)) {
        const index = findByLetter(e.key)
        if (index >= 0) onChange(options[index].value)
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((i) => Math.min(i + 1, last))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        e.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        e.preventDefault()
        setActiveIndex(last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (activeIndex >= 0) choose(activeIndex)
        break
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        break
      case 'Tab':
        if (activeIndex >= 0) choose(activeIndex)
        break
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const index = findByLetter(e.key)
          if (index >= 0) setActiveIndex(index)
        }
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${id}`}
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        className="input-field select-trigger"
        data-open={open || undefined}
      >
        <span className={selected ? '' : 'text-muted'}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={16} className="select-chevron" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            tabIndex={-1}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="select-list"
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex
              return (
                <li
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  data-active={index === activeIndex || undefined}
                  onPointerEnter={() => setActiveIndex(index)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(index)}
                  className="select-option"
                >
                  {option.label}
                  {isSelected && <Check size={15} className="text-highlight shrink-0" aria-hidden="true" />}
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
