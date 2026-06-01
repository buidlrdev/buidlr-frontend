import type { Metadata, Viewport } from 'next'
import { Orbitron, Rajdhani, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Providers } from './providers'
import './globals.css'

const orbitron = Orbitron({ 
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const rajdhani = Rajdhani({ 
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Buidlr - Build Apps with AI',
  description: 'Buidlr is an AI-powered app builder that lets you describe, generate, and deploy web applications using conversational AI. Build full-stack apps in minutes with natural language.',
  generator: 'Buidlr',
  keywords: [
    'AI app builder',
    'code generation',
    'web development',
    'no-code',
    'low-code',
    'AI coding assistant',
    'app generator',
    'Buidlr',
    'build apps with AI',
    'conversational AI',
    'full-stack development',
    'deploy apps',
    'web3',
    'dApp builder',
  ],
  authors: [{ name: 'Buidlr Team', url: 'https://buidlr.dev' }],
  creator: 'Buidlr Team',
  publisher: 'Buidlr Team',
  icons: {
    icon: [
      { url: '/logo.png', type: 'image/png' },
    ],
    apple: [
      { url: '/logo.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/logo.png',
  },
  manifest: '/manifest.json',
  openGraph: {
    title: 'Buidlr - Build Apps with AI',
    description: 'Describe. Generate. Deploy. Your AI construction machine for building apps with conversational AI.',
    type: 'website',
    siteName: 'Buidlr',
    images: [
      { 
        url: '/og-image.png', 
        width: 1200, 
        height: 630, 
        alt: 'Buidlr - Build Apps with AI',
        type: 'image/png',
      }
    ],
    url: 'https://buidlr.dev',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buidlr - Build Apps with AI',
    description: 'Describe. Generate. Deploy. Your AI construction machine for building apps with conversational AI.',
    images: ['/og-image.png'],
    creator: '@buidlrdev',
  },
}

export const viewport: Viewport = {
  themeColor: '#050508',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${orbitron.variable} ${rajdhani.variable} ${jetbrainsMono.variable} bg-background`}>
      <body className="font-sans antialiased min-h-screen noise-bg">
        <Providers>
          {children}
        </Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
