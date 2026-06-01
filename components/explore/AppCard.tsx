'use client'

import Image from 'next/image'
import { type ExploreApp } from '@/lib/api'
import { HudPanel, HudBadge } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface AppCardProps {
  app: ExploreApp
  onClick: () => void
}

export function AppCard({ app, onClick }: AppCardProps) {
  const creatorDisplay = app.creator.email 
    ? app.creator.email.split('@')[0]
    : app.creator.wallet 
      ? `${app.creator.wallet.slice(0, 6)}...${app.creator.wallet.slice(-4)}`
      : 'Anonymous'

  return (
    <button onClick={onClick} className="text-left w-full">
      <HudPanel className="group h-full hover:border-primary/30 transition-colors">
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
            <div className="flex flex-col items-center gap-2">
              <Image src="/logo.png" alt="" width={48} height={48} className="opacity-30" />
              <span className="text-xs text-muted-foreground/50 font-display uppercase tracking-wider">
                No Preview
              </span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors text-base">
            {app.name}
          </h3>
          <p className="text-xs text-muted-foreground mb-3">@{creatorDisplay}</p>
          
          {/* Tech tags */}
          {app.techTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {app.techTags.slice(0, 3).map((tag) => (
                <HudBadge key={tag} variant="default" className="text-[10px]">
                  {tag}
                </HudBadge>
              ))}
              {app.techTags.length > 3 && (
                <HudBadge variant="default" className="text-[10px]">
                  +{app.techTags.length - 3}
                </HudBadge>
              )}
            </div>
          )}

          {/* Clone count */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>{app.cloneCount} clones</span>
            </div>

            {/* Clone button hint */}
            <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity font-display uppercase tracking-wider">
              View
            </span>
          </div>
        </div>
      </HudPanel>
    </button>
  )
}
