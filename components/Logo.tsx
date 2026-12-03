import Link from 'next/link'

export default function Logo() {
  return (
    <Link href="/" className="font-display text-xl font-medium tracking-tight text-foreground">
      G<span className="text-highlight">.</span>Reis
    </Link>
  )
}
