import Link from 'next/link'

export default function Logo() {
  return (
    <Link href="/" className="font-display text-xl font-medium tracking-tight text-foreground">
      G<span className="text-accent">.</span>Reis
    </Link>
  )
}
