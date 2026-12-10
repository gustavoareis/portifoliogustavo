import type { Metadata } from 'next'
import { Cormorant_Garamond, DM_Sans } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import Footer from '@/components/Footer'
import Navigation from '@/components/Navigation'
import { SITE } from '@/lib/site'
import './globals.css'

const displayFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-display',
  display: 'swap',
})

const sansFont = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Desenvolvedor Web`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: ['desenvolvedor web', 'frontend', 'full stack', 'react', 'next.js', 'portfolio'],
  authors: [{ name: SITE.name }],
  icons: {
    icon: { url: '/favicon.svg', type: 'image/svg+xml' },
    apple: '/apple-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: '/',
    siteName: SITE.name,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${displayFont.variable} ${sansFont.variable}`} suppressHydrationWarning>
      <body>
        {/* Começa seguindo o sistema; o botão na navegação permite trocar manualmente. */}
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="theme-system">
          <div className="grain-overlay" aria-hidden="true" />
          <Navigation />
          <main>{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
