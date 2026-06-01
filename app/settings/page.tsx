'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { ApiKeysTab } from '@/components/settings/ApiKeysTab'
import { CreditsTab } from '@/components/settings/CreditsTab'
import { ProfileTab } from '@/components/settings/ProfileTab'
import { DomainsTab } from '@/components/settings/DomainsTab'
import { HudPanel, CircuitLine, HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'keys', label: 'API Keys' },
  { id: 'credits', label: 'Credits' },
  { id: 'domains', label: 'Domains' },
  { id: 'profile', label: 'Profile' },
]

function SettingsContent() {
  const searchParams = useSearchParams()
  const { isAuthenticated, isLoading } = useAuth()
  const [activeTab, setActiveTab] = useState('keys')

  // Check for tab query param
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && TABS.find(t => t.id === tab)) {
      setActiveTab(tab)
    }
  }, [searchParams])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <HexSpinner size={60} />
        </main>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Image src="/logo.png" alt="" width={60} height={60} className="mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground mb-4">Please connect to access settings</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <CircuitLine className="flex-1" />
            <h1 className="font-display text-xl md:text-2xl uppercase tracking-[0.15em] text-foreground">
              Settings
            </h1>
            <CircuitLine className="flex-1" />
          </div>

          {/* Tabs */}
          <HudPanel className="mb-6">
            <div className="flex border-b border-border">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex-1 py-3 px-4 text-sm font-display uppercase tracking-wider transition-colors',
                    activeTab === tab.id
                      ? 'text-primary border-b-2 border-primary -mb-px'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </HudPanel>

          {/* Tab content */}
          {activeTab === 'keys' && <ApiKeysTab />}
          {activeTab === 'credits' && <CreditsTab />}
          {activeTab === 'domains' && <DomainsTab />}
          {activeTab === 'profile' && <ProfileTab />}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <HexSpinner size={60} />
        </main>
        <Footer />
      </div>
    }>
      <SettingsContent />
    </Suspense>
  )
}
