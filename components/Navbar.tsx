'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useCredits } from '@/contexts/CreditsContext'
import { useChat } from '@/contexts/ChatContext'
import { GlitchText, HudBadge } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

export function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated, login, logout, isLoading } = useAuth()
  const { balance } = useCredits()
  const { sessions, currentSession, joinSession } = useChat()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sessionsOpen, setSessionsOpen] = useState(false)

  const isAgentBuilder = pathname?.startsWith('/agents/create')
  const isAgentPages = pathname?.startsWith('/agents')

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto max-w-screen-2xl px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Left: Logo + Sessions */}
          <div className="flex items-center gap-4">
            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 text-foreground hover:text-primary transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <Image
                src="/logo.png"
                alt="Buidlr Logo"
                width={32}
                height={32}
                className="transition-transform group-hover:scale-110"
              />
              <GlitchText className="font-display text-xl font-bold tracking-wider text-foreground group-hover:text-primary transition-colors">
                BUIDLR
              </GlitchText>
            </Link>

            {/* Sessions dropdown or Agent indicator - Desktop */}
            {isAuthenticated && (
              <div className="hidden lg:block relative">
                {isAgentBuilder ? (
                  <span className="text-sm text-warning font-display uppercase tracking-wider">
                    Agent Builder
                  </span>
                ) : isAgentPages ? (
                  <span className="text-sm text-warning font-display uppercase tracking-wider">
                    Agents
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => setSessionsOpen(!sessionsOpen)}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <span className="font-medium">
                        {currentSession?.title || 'Sessions'}
                      </span>
                      <svg className={cn('w-4 h-4 transition-transform', sessionsOpen && 'rotate-180')} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {sessionsOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setSessionsOpen(false)} />
                        <div className="absolute top-full left-0 mt-1 w-64 bg-card border border-border hud-panel z-20">
                          <div className="p-2 max-h-64 overflow-y-auto">
                            {sessions.length === 0 ? (
                              <p className="text-sm text-muted-foreground p-2">No sessions yet</p>
                            ) : (
                              sessions.slice(0, 10).map((session) => (
                                <button
                                  key={session.id}
                                  className={cn(
                                    'w-full text-left px-3 py-2 text-sm hover:bg-muted/50 transition-colors flex items-center gap-2',
                                    currentSession?.id === session.id && 'bg-primary/10 text-primary'
                                  )}
                                  onClick={() => {
                                    joinSession(session.id)
                                    setSessionsOpen(false)
                                  }}
                                >
                                  <span className={cn(
                                    'w-2 h-2 rounded-full',
                                    session.status === 'running' && 'bg-primary animate-pulse',
                                    session.status === 'stopped' && 'bg-muted-foreground',
                                    session.status === 'none' && 'bg-muted-foreground/50'
                                  )} />
                                  <span className="truncate flex-1">{session.title}</span>
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right: Nav items */}
          <div className="flex items-center gap-2">
            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              {isAuthenticated && (
                <>
                  <NavLink href="/builder">Builder</NavLink>
                  <NavLink href="/agents">Agents</NavLink>
                </>
              )}
              <NavLink href="/explore">Explore</NavLink>
              <NavLink href="/docs">Docs</NavLink>
            </div>

            {/* Credits pill - show when logged in */}
            {isAuthenticated && (
              <Link
                href="/settings?tab=credits"
                className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 hover:bg-primary/20 transition-colors"
                style={{
                  clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))'
                }}
              >
                <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="font-display text-sm text-primary">
                  {balance.toFixed(2)}
                </span>
              </Link>
            )}

            {/* Settings - show when logged in */}
            {isAuthenticated && (
              <Link
                href="/settings"
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Settings"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>
            )}

            {/* Logout button - show when logged in */}
            {isAuthenticated && (
              <button
                onClick={() => {
                  logout()
                  router.push('/')
                }}
                className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Logout"
                title="Logout"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                </svg>
              </button>
            )}

            {/* Login button */}
            {!isAuthenticated && !isLoading && (
              <button
                onClick={login}
                className="relative px-4 py-2 font-display text-sm uppercase tracking-wider text-primary border border-primary hover:bg-primary hover:text-primary-foreground transition-all circuit-border"
                style={{
                  clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
                }}
              >
                Connect
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-card">
          <div className="p-4 space-y-2">
            {isAuthenticated && (
              <>
                <MobileNavLink href="/builder" onClick={() => setMobileMenuOpen(false)}>
                  Builder
                </MobileNavLink>
                <MobileNavLink href="/agents" onClick={() => setMobileMenuOpen(false)}>
                  Agents
                </MobileNavLink>
              </>
            )}
            <MobileNavLink href="/explore" onClick={() => setMobileMenuOpen(false)}>
              Explore
            </MobileNavLink>
            <MobileNavLink href="/docs" onClick={() => setMobileMenuOpen(false)}>
              Docs
            </MobileNavLink>
            {isAuthenticated && (
              <>
                <MobileNavLink href="/settings" onClick={() => setMobileMenuOpen(false)}>
                  Settings
                </MobileNavLink>
                <div className="pt-2 border-t border-border">
                  <p className="text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
                    Sessions
                  </p>
                  {sessions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No sessions yet</p>
                  ) : (
                    sessions.slice(0, 5).map((session) => (
                      <button
                        key={session.id}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-muted/50 transition-colors flex items-center gap-2"
                        onClick={() => {
                          joinSession(session.id)
                          setMobileMenuOpen(false)
                        }}
                      >
                        <span className={cn(
                          'w-2 h-2 rounded-full',
                          session.status === 'running' && 'bg-primary animate-pulse',
                          session.status === 'stopped' && 'bg-muted-foreground',
                          session.status === 'none' && 'bg-muted-foreground/50'
                        )} />
                        <span className="truncate">{session.title}</span>
                      </button>
                    ))
                  )}
                </div>
                <button
                  onClick={() => { logout(); router.push('/'); setMobileMenuOpen(false) }}
                  className="w-full text-left px-3 py-2 text-destructive hover:bg-destructive/10 transition-colors font-medium mt-2"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium uppercase tracking-wide"
    >
      <GlitchText>{children}</GlitchText>
    </Link>
  )
}

function MobileNavLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="block px-3 py-2 text-foreground hover:text-primary hover:bg-muted/50 transition-colors font-medium"
    >
      {children}
    </Link>
  )
}
