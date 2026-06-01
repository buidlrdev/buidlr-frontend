'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { fetchExploreAppDetail, cloneApp, type ExploreDetailResponse } from '@/lib/api'
import { HudPanel, HudBadge, HexSpinner, CircuitLine } from '@/components/ui/hud'
import { FileCard } from '@/components/chat/FileCard'
import { cn } from '@/lib/utils'

interface AppDetailModalProps {
  appId: string
  onClose: () => void
}

export function AppDetailModal({ appId, onClose }: AppDetailModalProps) {
  const router = useRouter()
  const { isAuthenticated, login, getAccessToken } = useAuth()
  const [app, setApp] = useState<ExploreDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCloning, setIsCloning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadApp() {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetchExploreAppDetail(appId)
        if (res.success && res.data) {
          setApp(res.data)
        } else {
          setError(res.error || 'Failed to load app')
        }
      } catch (err) {
        setError('Failed to load app details')
      } finally {
        setIsLoading(false)
      }
    }
    loadApp()
  }, [appId])

  const handleClone = async () => {
    if (!isAuthenticated) {
      login()
      return
    }

    setIsCloning(true)
    try {
      const res = await cloneApp(appId, getAccessToken)
      if (res.success && res.data) {
        // Redirect to builder with the new session
        router.push(`/?session=${res.data.sessionId}`)
      } else {
        setError(res.error || 'Failed to clone app')
      }
    } catch (err) {
      setError('Failed to clone app')
    } finally {
      setIsCloning(false)
    }
  }

  const creatorDisplay = app?.creator.email 
    ? app.creator.email.split('@')[0]
    : app?.creator.wallet 
      ? `${app.creator.wallet.slice(0, 6)}...${app.creator.wallet.slice(-4)}`
      : 'Anonymous'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/90 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-6xl max-h-[90vh] overflow-hidden">
        <HudPanel variant="lg" className="overflow-hidden">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 text-muted-foreground hover:text-foreground transition-colors bg-card/80 backdrop-blur"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <HexSpinner size={60} />
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <Image src="/logo.png" alt="" width={48} height={48} className="mx-auto mb-4 opacity-30" />
              <p className="text-destructive">{error}</p>
            </div>
          ) : app ? (
            <div className="flex flex-col lg:flex-row max-h-[90vh]">
              {/* Left Panel - App Info */}
              <div className="lg:w-1/2 overflow-y-auto border-b lg:border-b-0 lg:border-r border-border">
                {/* Header */}
                <div className="p-6 border-b border-border">
                  <div className="flex flex-col gap-4">
                    <div>
                      <h2 className="font-display text-2xl text-foreground mb-1 pr-10">
                        {app.name}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        by @{creatorDisplay}
                      </p>
                    </div>

                    <button
                      onClick={handleClone}
                      disabled={isCloning}
                      className={cn(
                        'flex items-center justify-center gap-2 px-6 py-3 w-full sm:w-auto',
                        'bg-primary text-primary-foreground',
                        'font-display text-sm uppercase tracking-wider',
                        'hover:bg-primary/90 disabled:opacity-50 transition-colors'
                      )}
                      style={{
                        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
                      }}
                    >
                      {isCloning ? (
                        <>
                          <HexSpinner size={16} />
                          Cloning...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          Clone to My Builder
                        </>
                      )}
                    </button>
                  </div>

                  {/* Description */}
                  {app.description && (
                    <p className="text-sm text-foreground/80 mt-4">
                      {app.description}
                    </p>
                  )}

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    {/* Tech tags */}
                    {app.techTags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {app.techTags.map((tag) => (
                          <HudBadge key={tag} variant="default">
                            {tag}
                          </HudBadge>
                        ))}
                      </div>
                    )}

                  {/* Clone count */}
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>{app.cloneCount} clones</span>
                  </div>

                  {/* Custom domain if exists */}
                  {(app.customDomain || app.custom_domain) && (
                    <div className="flex items-center gap-1.5 text-sm text-primary">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.658 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                      <a
                        href={`https://${app.customDomain || app.custom_domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline font-mono"
                      >
                        {app.customDomain || app.custom_domain}
                      </a>
                    </div>
                  )}
                  </div>
                </div>

                {/* Files */}
                <div className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <CircuitLine className="flex-1" />
                    <h3 className="font-display text-sm uppercase tracking-[0.15em] text-muted-foreground">
                      Files ({app.files.length})
                    </h3>
                    <CircuitLine className="flex-1" />
                  </div>

                  <div className="space-y-2">
                    {app.files.map((file, index) => (
                      <FileCard
                        key={`${file.path}-${index}`}
                        file={{
                          path: file.path,
                          action: file.action as 'create' | 'update' | 'delete',
                          content: file.content,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Panel - Live Preview */}
              <div className="lg:w-1/2 flex flex-col bg-muted/20 min-h-[300px] lg:min-h-0">
                <div className="flex items-center justify-between p-3 bg-card border-b border-border">
                  <span className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                    Live Preview
                  </span>
                  {app.previewUrl && (
                    <a
                      href={app.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      Open in new tab
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
                {app.previewUrl ? (
                  <iframe
                    src={app.previewUrl}
                    className="flex-1 w-full border-0 min-h-[300px] lg:min-h-[500px]"
                    title="App Preview"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  />
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                      <Image src="/logo.png" alt="" width={60} height={60} className="mx-auto mb-3 opacity-20" />
                      <p className="text-sm text-muted-foreground">No preview available</p>
                      <p className="text-xs text-muted-foreground/60 mt-1">Container may be stopped</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </HudPanel>
      </div>
    </div>
  )
}
