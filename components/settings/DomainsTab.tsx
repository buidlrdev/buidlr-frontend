'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel, HudBadge, HexSpinner } from '@/components/ui/hud'
import { DomainSettings } from './DomainSettings'

interface PublishedApp {
  id: string
  name: string
  previewUrl?: string
  customDomain?: string | null
  custom_domain?: string | null
  cloneCount: number
  isPublic: boolean
}

export function DomainsTab() {
  const { getAccessToken } = useAuth()
  const [publishedApps, setPublishedApps] = useState<PublishedApp[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchMyApps() {
      try {
        const token = await getAccessToken()
        if (!token) return

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/publish/my`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
        const data = await res.json()
        if (data.success) {
          setPublishedApps(Array.isArray(data.data) ? data.data : [])
        } else {
          setError(data.error || 'Failed to load published apps')
        }
      } catch (err) {
        setError('Failed to load published apps')
      } finally {
        setIsLoading(false)
      }
    }
    fetchMyApps()
  }, [getAccessToken])

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <HexSpinner size={40} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/30 text-destructive text-sm">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="font-display text-sm uppercase tracking-[0.2em] text-muted-foreground">
        Published Apps
      </h2>

      {publishedApps.length === 0 ? (
        <p className="text-xs text-muted-foreground">No published apps yet. Publish an app from the builder to manage custom domains.</p>
      ) : (
        <div className="space-y-4">
          {publishedApps.map((app) => (
            <HudPanel key={app.id} className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <h3 className="font-display text-sm uppercase tracking-wider">{app.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {app.previewUrl ? (
                      <a href={app.previewUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">
                        {app.previewUrl} ↗
                      </a>
                    ) : 'No preview URL'}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">⑂ {app.cloneCount}</span>
                  <HudBadge variant={app.isPublic ? 'success' : 'default'}>
                    {app.isPublic ? 'Public' : 'Private'}
                  </HudBadge>
                </div>
              </div>

              {/* Domain settings for this app */}
              <DomainSettings
                appId={app.id}
                currentDomain={app.customDomain || app.custom_domain || null}
                onDomainChange={() => {
                  // Optionally refresh the app list or update the UI
                }}
              />
            </HudPanel>
          ))}
        </div>
      )}
    </div>
  )
}
