interface SectionLabelProps {
  children: React.ReactNode
  className?: string
}

export default function SectionLabel({ children, className = '' }: SectionLabelProps) {
  return (
    <div className={`section-label ${className}`}>
      <span className="w-8 h-px bg-accent" aria-hidden="true" />
      {children}
    </div>
  )
}
