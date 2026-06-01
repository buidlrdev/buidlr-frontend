'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel, HudBadge, HexSpinner } from '@/components/ui/hud'

interface DomainSettingsProps {
  appId: string
  currentDomain?: string | null
  onDomainChange?: (domain: string | null) => void
}

export function DomainSettings({ appId, currentDomain, onDomainChange }: DomainSettingsProps) {
  const { getAccessToken } = useAuth()
  const [domain, setDomain] = useState(currentDomain || '')
  const [status, setStatus] = useState<'idle' | 'saving' | 'pending_dns' | 'requesting_ssl' | 'active' | 'error'>(
    currentDomain ? 'active' : 'idle'
  )
  const [instructions, setInstructions] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const handleSetDomain = async () => {
    if (!domain.trim()) return
    setStatus('saving')
    setError(null)

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/publish/${appId}/domain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ domain: domain.trim() }),
      })
      const data = await res.json()
      if (data.success) {
        setStatus('pending_dns')
        setInstructions(data.data.instructions)
      } else {
        setError(data.error)
        setStatus('error')
      }
    } catch (err: any) {
      setError(err.message)
      setStatus('error')
    }
  }

  const handleRequestSSL = async () => {
    setStatus('requesting_ssl')
    setError(null)

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/publish/${appId}/domain/ssl`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setStatus('active')
        onDomainChange?.(domain.trim())
      } else {
        setError(data.error)
        setStatus('pending_dns')
      }
    } catch (err: any) {
      setError(err.message)
      setStatus('pending_dns')
    }
  }

  const handleRemoveDomain = async () => {
    setIsRemoving(true)
    setError(null)

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/publish/${appId}/domain`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) {
        setDomain('')
        setStatus('idle')
        setInstructions(null)
        onDomainChange?.(null)
      } else {
        setError(data.error)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm uppercase tracking-wider">Custom Domain</h3>
        {status === 'active' && (
          <HudBadge variant="success">Active</HudBadge>
        )}
      </div>

      {error && (
        <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-xs">
          {error}
        </div>
      )}

      {/* Step 1: Enter domain */}
      {(status === 'idle' || status === 'saving' || status === 'error') && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Connect your own domain to this app. Your app will be accessible at your custom URL.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={domain}
              onChange={e => setDomain(e.target.value)}
              placeholder="myapp.com"
              className="flex-1 bg-background border border-border px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none font-mono"
            />
            <button
              onClick={handleSetDomain}
              disabled={status === 'saving' || !domain.trim()}
              className="px-5 py-2.5 text-xs font-display uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {status === 'saving' ? 'Setting up...' : 'Connect'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: DNS Instructions */}
      {status === 'pending_dns' && instructions && (
        <div className="space-y-4">
          <HudPanel className="p-4 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning text-xs font-bold flex items-center justify-center">1</span>
              <p className="text-xs font-display uppercase tracking-wider text-warning">Update your DNS</p>
            </div>

            <p className="text-xs text-muted-foreground">
              Add the following DNS record to your domain provider:
            </p>

            <div className="bg-background border border-border p-4 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="text-foreground font-bold">{instructions.type}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Name:</span>
                <span className="text-foreground">{instructions.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Value:</span>
                <div className="flex items-center gap-2">
                  <span className="text-primary">{instructions.value}</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(instructions.value)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    title="Copy"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">{instructions.note}</p>
          </HudPanel>

          <HudPanel className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">2</span>
              <p className="text-xs font-display uppercase tracking-wider">Setup SSL</p>
            </div>

            <p className="text-xs text-muted-foreground">
              After updating your DNS (wait 1-5 minutes for propagation), click below to enable HTTPS:
            </p>

            <button
              onClick={handleRequestSSL}
              className="w-full py-2.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors"
            >
              I&apos;ve updated DNS → Enable SSL
            </button>
          </HudPanel>

          <button
            onClick={() => { setStatus('idle'); setInstructions(null) }}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Go back
          </button>
        </div>
      )}

      {/* Step 2.5: Requesting SSL */}
      {status === 'requesting_ssl' && (
        <HudPanel className="p-6 text-center space-y-3">
          <div className="flex justify-center">
            <HexSpinner size={40} />
          </div>
          <p className="text-xs text-primary font-display uppercase tracking-wider animate-pulse">
            Requesting SSL certificate...
          </p>
          <p className="text-xs text-muted-foreground">
            This may take 30-60 seconds
          </p>
        </HudPanel>
      )}

      {/* Step 3: Domain Active */}
      {status === 'active' && (
        <div className="space-y-3">
          <HudPanel className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <div>
                  <p className="text-sm font-mono text-foreground">{domain || currentDomain}</p>
                  <a
                    href={`https://${domain || currentDomain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline"
                  >
                    https://{domain || currentDomain} ↗
                  </a>
                </div>
              </div>
              <button
                onClick={handleRemoveDomain}
                disabled={isRemoving}
                className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors disabled:opacity-50"
              >
                {isRemoving ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </HudPanel>
        </div>
      )}
    </div>
  )
}
