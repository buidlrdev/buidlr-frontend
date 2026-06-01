'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel, HudBadge } from '@/components/ui/hud'

export function ProfileTab() {
  const { user, logout } = useAuth()
  const [copied, setCopied] = useState(false)

  const copyWallet = async () => {
    if (user?.wallet) {
      await navigator.clipboard.writeText(user.wallet)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      {/* User info */}
      <HudPanel className="p-6">
        <h3 className="font-display text-sm uppercase tracking-widest text-foreground mb-4">
          Account Information
        </h3>

        <div className="space-y-4">
          {/* Email */}
          {user?.email && (
            <div>
              <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-1">
                Email
              </label>
              <p className="text-foreground">{user.email}</p>
            </div>
          )}

          {/* Wallet */}
          {user?.wallet && (
            <div>
              <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-1">
                Wallet Address
              </label>
              <div className="flex items-center gap-2">
                <code className="font-mono text-sm text-foreground bg-muted/50 px-3 py-1.5 flex-1 truncate">
                  {user.wallet}
                </code>
                <button
                  onClick={copyWallet}
                  className="p-2 text-muted-foreground hover:text-primary transition-colors"
                  aria-label="Copy wallet address"
                >
                  {copied ? (
                    <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* User ID */}
          <div>
            <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-1">
              User ID
            </label>
            <p className="text-sm text-muted-foreground font-mono">{user?.id}</p>
          </div>
        </div>
      </HudPanel>

      {/* Connected methods */}
      <HudPanel className="p-6">
        <h3 className="font-display text-sm uppercase tracking-widest text-foreground mb-4">
          Connected Login Methods
        </h3>

        <div className="space-y-2">
          {user?.email && (
            <div className="flex items-center gap-3 p-3 bg-muted/30">
              <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
              <span className="flex-1 text-foreground">Email</span>
              <HudBadge variant="success">Connected</HudBadge>
            </div>
          )}

          {user?.wallet && (
            <div className="flex items-center gap-3 p-3 bg-muted/30">
              <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
              </svg>
              <span className="flex-1 text-foreground">Wallet</span>
              <HudBadge variant="success">Connected</HudBadge>
            </div>
          )}
        </div>
      </HudPanel>

      {/* Logout */}
      <button
        onClick={logout}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 border border-destructive/30 text-destructive hover:bg-destructive/10 font-display text-sm uppercase tracking-wider transition-colors"
        style={{
          clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
        }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Logout
      </button>
    </div>
  )
}
