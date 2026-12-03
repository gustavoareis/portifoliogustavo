import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center px-6">
        <p className="font-display font-light leading-none mb-4 text-border text-[clamp(6rem,20vw,14rem)]">404</p>
        <h1 className="font-display text-2xl font-light mb-3">Página não encontrada</h1>
        <p className="text-base mb-8 text-muted">Talvez ela tenha se perdido na floresta.</p>
        <Link href="/" className="btn-primary inline-flex">
          <ArrowLeft size={16} /> Voltar ao início
        </Link>
      </div>
    </div>
  )
}
