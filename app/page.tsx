'use client'

import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { HeroLanding } from '@/components/HeroLanding'
import { useAuth } from '@/contexts/AuthContext'
import { HexSpinner } from '@/components/ui/hud'

export default function HomePage() {
  const { isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <HexSpinner size={60} className="mx-auto mb-4" />
            <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
              Loading...
            </p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroLanding />
      </main>
      <Footer />
    </div>
  )
}

