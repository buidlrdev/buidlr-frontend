'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel, ParticleGrid, CircuitLine, HudBadge, ChevronRight, HexSpinner } from '@/components/ui/hud'
import { fetchExploreApps, type ExploreApp } from '@/lib/api'
import { cn } from '@/lib/utils'

export function HeroLanding() {
  const { login, isLoading, getAccessToken, isAuthenticated } = useAuth()
  const router = useRouter()
  const [recentApps, setRecentApps] = useState<ExploreApp[]>([])
  const [appsLoading, setAppsLoading] = useState(true)
  const [templates, setTemplates] = useState<Template[]>([])
  const [loadingTemplates, setLoadingTemplates] = useState(true)
  const [usingTemplate, setUsingTemplate] = useState(false)

  useEffect(() => {
    async function loadRecentApps() {
      try {
        const res = await fetchExploreApps({ limit: 4, sort: 'recent' })
        if (res.success && res.data) {
          setRecentApps(res.data.apps)
        }
      } catch (error) {
        console.error('Failed to load recent apps:', error)
      } finally {
        setAppsLoading(false)
      }
    }
    loadRecentApps()
  }, [])

  useEffect(() => {
    async function loadTemplates() {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/templates`)
        if (!res.ok) {
          console.error('Failed to load templates:', res.status)
          setLoadingTemplates(false)
          return
        }
        const data = await res.json()
        if (data.success && data.data) {
          setTemplates(data.data)
        }
      } catch (error) {
        console.error('Failed to load templates:', error)
      } finally {
        setLoadingTemplates(false)
      }
    }
    loadTemplates()
  }, [])

  const handleStartBuilding = () => {
    login()
  }

  const getCategoryIcon = (category: string) => {
    const iconMap: Record<string, JSX.Element> = {
      landing: (
        // Globe/Website icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.75 9.75 0 100-19.5A9.75 9.75 0 0012 21zm0 0c4.296 0 7.875-2.232 7.875-5m0 0c0-1.155-1.125-2.362-3.078-3.189m0 0c1.953-.827 3.078-2.034 3.078-3.189 0-2.768-3.579-5-7.875-5s-7.875 2.232-7.875 5c0 1.155 1.125 2.362 3.078 3.189m0 0c-1.953.827-3.078 2.034-3.078 3.189m0 0c0 2.768 3.579 5 7.875 5" />
        </svg>
      ),
      dapp: (
        // Blockchain/Chain icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 8a4 4 0 100 8H4m16-8a4 4 0 110 8h3M9 12a1 1 0 11-2 0 1 1 0 012 0zm8 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
      ),
      portfolio: (
        // Briefcase/Portfolio icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.75A2.25 2.25 0 0118 21H6a2.25 2.25 0 01-2.25-2.25v-4.75m16.5 0L12 10.575M3.75 14.15L12 10.575m0 0L20.25 14.15M6 3.75h12a2.25 2.25 0 012.25 2.25v2.25H3.75V6a2.25 2.25 0 012.25-2.25z" />
        </svg>
      ),
      dashboard: (
        // Chart/Dashboard icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 6.75c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v13.5c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V6.75zm6-6c-.621 0-1.125.504-1.125 1.125v19.5c0 .621.504 1.125 1.125 1.125h2.25c.621 0 1.125-.504 1.125-1.125V1.875c0-.621-.504-1.125-1.125-1.125h-2.25z" />
        </svg>
      ),
      ecommerce: (
        // Shopping Cart icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.622 0 1.18.307 1.497.776l2.457 3.285a.75.75 0 001.06.041L7.5 6.75m0 0L5.25 9m2.25-3L9 6.75m0 0l1.005-1.338a.75.75 0 011.06-.041l2.457 3.285c.317.469.875.776 1.497.776H19.5m0 0a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5zm-16.5.5h16.5" />
        </svg>
      ),
      blog: (
        // Document/Article icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-11.581.20224a48.15.150 0 015.674-.5c4.539 0 8.74.291 11.882.817.61.054 1.118.432 1.118 1.07v5.5c0 .638-.507 1.016-1.118 1.07-3.142.526-7.343.817-11.882.817-1.923 0-3.716-.98-4.664-2.606m0 0A48.667 48.667 0 015.497 11m0 0A48.667 48.667 0 0112 20.226" />
        </svg>
      ),
      game: (
        // Gamepad icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00-.322-4.346m0 0A9.036 9.036 0 0012 3c4.478 0 8.268 2.943 9.542 7.029" />
        </svg>
      ),
      other: (
        // Box/Package icon
        <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m0 0l-9-5.25m9 5.25v10.5m0 0l-4.5-2.25m4.5 2.25l4.5-2.25m0 0l9-5.25" />
        </svg>
      ),
    }
    return iconMap[category] || iconMap['other']
  }

  const getCategoryEmoji = (category: string): string => {
    const emojiMap: Record<string, string> = {
      landing: '🌐',
      dapp: '⛓️',
      portfolio: '👤',
      dashboard: '📊',
      ecommerce: '🛒',
      blog: '✍️',
      game: '🎮',
      other: '📦',
    }
    return emojiMap[category] || '📦'
  }

  const handleUseTemplate = async (templateId: string) => {
    try {
      const token = await getAccessToken()
      if (!token) {
        login()
        return
      }

      setUsingTemplate(true)
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/templates/${templateId}/use`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      })
      const data = await res.json()
      if (data.success) {
        router.push('/builder')
      }
    } catch (err) {
      console.error('Failed to use template:', err)
      setUsingTemplate(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex flex-col">
      {/* Hero Section */}
      <section className="flex-1 flex flex-col items-center justify-center relative overflow-hidden px-4 py-16">
        {/* Background effects */}
        <ParticleGrid className="opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />

        {/* Logo Animation */}
        <div className="relative mb-8">
          <div className="relative w-[180px] h-[180px] md:w-[220px] md:h-[220px] flex items-center justify-center">
            {/* Outer glow ring */}
            <div className="absolute inset-0 rounded-full border border-primary/20 animate-ping" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-4 rounded-full border border-primary/10 animate-pulse" style={{ animationDuration: '2s' }} />
            {/* Main logo */}
            <Image
              src="/logo.png"
              alt="Buidlr Logo"
              width={160}
              height={160}
              className="animate-pulse relative z-10"
              style={{ animationDuration: '3s' }}
            />
          </div>
        </div>

        {/* Headline */}
        <div className="text-center relative z-10 max-w-3xl">
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold tracking-wider text-foreground mb-4">
            BUILD APPS WITH <span className="text-primary">BUIDLR</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-2 font-medium">
            Describe. Generate. Deploy.
          </p>
          <p className="text-sm text-muted-foreground mb-8">
            Your AI construction machine.
          </p>

          {/* CTA Button */}
          <button
            onClick={() => {
              if (isAuthenticated) {
                router.push('/builder')
              } else {
                login()
              }
            }}
            disabled={isLoading}
            className="group relative inline-flex items-center gap-2 px-8 py-3 font-display text-sm uppercase tracking-widest bg-primary text-primary-foreground hover:bg-primary/90 transition-all disabled:opacity-50"
            style={{
              clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))'
            }}
          >
            Start Building
            <ChevronRight className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-16 max-w-4xl mx-auto w-full px-4">
          <FeatureCard
            icon={
              <svg className="w-8 h-8 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
            }
            title="CHAT"
            description="Describe your app in natural language"
          />
          <FeatureCard
            icon={
              <svg className="w-8 h-8 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
              </svg>
            }
            title="BUILD"
            description="AI generates code in real-time"
          />
          <FeatureCard
            icon={
              <svg className="w-8 h-8 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
              </svg>
            }
            title="SHIP"
            description="Preview and deploy instantly"
          />
        </div>
      </section>

      {/* Templates Section */}
      <section className="py-16 px-4 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-sm uppercase tracking-[0.3em] text-muted-foreground text-center mb-2">
            Start from a Template
          </h2>
          <p className="text-center text-muted-foreground text-xs mb-8">
            Choose a template and customize it with AI
          </p>

          {loadingTemplates ? (
            <div className="flex justify-center py-8">
              <HexSpinner size={40} />
            </div>
          ) : templates.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm">No templates available</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleUseTemplate(t.id)}
                  disabled={usingTemplate}
                  className="bg-card border border-border hover:border-primary/30 transition-all text-left group p-5 space-y-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      {getCategoryIcon(t.category)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm uppercase tracking-wider group-hover:text-primary transition-colors line-clamp-1">
                        {t.name}
                      </h3>
                      <span className="text-[10px] text-muted-foreground">{t.useCount} uses</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{t.description}</p>
                  {t.techTags?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {t.techTags.slice(0, 3).map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 text-[9px] font-display uppercase text-primary/60 border border-primary/15">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently Built Section */}
      <section className="py-12 px-4 border-t border-border">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <CircuitLine className="flex-1" />
            <h2 className="font-display text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Recently Built
            </h2>
            <CircuitLine className="flex-1" />
          </div>

          {appsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-48 bg-card border border-border animate-pulse hud-panel" />
              ))}
            </div>
          ) : recentApps.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>No apps published yet. Be the first to build something!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentApps.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          )}

          {recentApps.length > 0 && (
            <div className="text-center mt-8">
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium uppercase tracking-wider"
              >
                View All Builds
                <ChevronRight />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <HudPanel className="p-6 text-center border border-border hover:border-primary/30 transition-colors">
      <div className="mb-3 flex justify-center">{icon}</div>
      <h3 className="font-display text-sm uppercase tracking-widest text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </HudPanel>
  )
}

function AppCard({ app }: { app: ExploreApp }) {
  const creatorDisplay = app.creator.email 
    ? app.creator.email.split('@')[0]
    : app.creator.wallet 
      ? `${app.creator.wallet.slice(0, 6)}...${app.creator.wallet.slice(-4)}`
      : 'Anonymous'

  return (
    <Link href={`/explore?app=${app.id}`}>
      <HudPanel className="group h-full hover:border-primary/30 transition-colors cursor-pointer">
        {/* Preview thumbnail */}
        <div className="h-40 bg-muted/30 flex items-center justify-center border-b border-border overflow-hidden relative">
          {app.previewUrl ? (
            <iframe
              src={app.previewUrl}
              className="w-[200%] h-[200%] border-0 pointer-events-none absolute top-0 left-0"
              title={app.name}
              sandbox="allow-scripts allow-same-origin"
              style={{ transform: 'scale(0.5)', transformOrigin: 'top left' }}
            />
          ) : (
            <Image src="/logo.png" alt="" width={40} height={40} className="opacity-30" />
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {app.name}
          </h3>
          <p className="text-xs text-muted-foreground mb-2">@{creatorDisplay}</p>
          
          {/* Tech tags */}
          <div className="flex flex-wrap gap-1 mb-2">
            {app.techTags.slice(0, 3).map((tag) => (
              <HudBadge key={tag} variant="default" className="text-[10px]">
                {tag}
              </HudBadge>
            ))}
          </div>

          {/* Clone count */}
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>{app.cloneCount}</span>
          </div>
        </div>
      </HudPanel>
    </Link>
  )
}
