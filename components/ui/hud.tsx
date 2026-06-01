import { cn } from '@/lib/utils'
import { type ReactNode } from 'react'
import Image from 'next/image'

interface HudPanelProps {
  children: ReactNode
  className?: string
  variant?: 'default' | 'lg' | 'glow'
  animated?: boolean
}

export function HudPanel({ children, className, variant = 'default', animated = false }: HudPanelProps) {
  return (
    <div
      className={cn(
        'relative bg-card border border-border',
        variant === 'default' && 'hud-panel',
        variant === 'lg' && 'hud-panel hud-panel-lg',
        variant === 'glow' && 'hud-panel pulse-glow',
        animated && 'circuit-border',
        className
      )}
    >
      {children}
    </div>
  )
}

interface HudBadgeProps {
  children: ReactNode
  className?: string
  variant?: 'default' | 'success' | 'warning' | 'error' | 'violet'
}

export function HudBadge({ children, className, variant = 'default' }: HudBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 text-xs font-display uppercase tracking-wider',
        'clip-path-[polygon(0_0,calc(100%-4px)_0,100%_4px,100%_100%,4px_100%,0_calc(100%-4px))]',
        variant === 'default' && 'bg-muted text-foreground',
        variant === 'success' && 'bg-primary/20 text-primary',
        variant === 'warning' && 'bg-warning/20 text-warning',
        variant === 'error' && 'bg-destructive/20 text-destructive',
        variant === 'violet' && 'bg-secondary/20 text-secondary',
        className
      )}
      style={{
        clipPath: 'polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px))'
      }}
    >
      {children}
    </span>
  )
}

export function HexSpinner({ className, size = 60 }: { className?: string; size?: number }) {
  return (
    <div className={cn('relative flex items-center justify-center', className)} style={{ width: size, height: size }}>
      {/* Spinning logo */}
      <Image
        src="/spinner.png"
        alt="Loading"
        width={size}
        height={size}
        className="animate-spin"
        style={{ animationDuration: '2s' }}
      />
      {/* Outer glow ring */}
      <div 
        className="absolute inset-0 rounded-full border border-primary/30 animate-ping"
        style={{ animationDuration: '2s' }}
      />
    </div>
  )
}

export function GlitchText({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('glitch-text inline-block', className)}>
      {children}
    </span>
  )
}

export function CircuitLine({ className }: { className?: string }) {
  return (
    <div className={cn('h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent', className)} />
  )
}

export function ScanLineOverlay({ className }: { className?: string }) {
  return (
    <div className={cn('scan-line absolute inset-0 pointer-events-none overflow-hidden', className)} />
  )
}

export function GridBackground({ className }: { className?: string }) {
  return (
    <div className={cn('absolute inset-0 grid-bg pointer-events-none', className)} />
  )
}

export function ParticleGrid({ className }: { className?: string }) {
  return (
    <div className={cn('absolute inset-0 particle-grid pointer-events-none', className)} />
  )
}

// Mech Eye / Geometric Orb for Hero
export function MechEye({ className, size = 200 }: { className?: string; size?: number }) {
  return (
    <div className={cn('relative', className)} style={{ width: size, height: size }}>
      {/* Outer ring */}
      <svg className="absolute inset-0 animate-spin" style={{ animationDuration: '20s' }} viewBox="0 0 200 200">
        <circle
          cx="100"
          cy="100"
          r="95"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="20 10"
          className="text-primary/30"
        />
      </svg>
      
      {/* Hexagon rings */}
      <svg className="absolute inset-0 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} viewBox="0 0 200 200">
        <polygon
          points="100,10 180,55 180,145 100,190 20,145 20,55"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-primary/40"
        />
      </svg>
      
      <svg className="absolute" style={{ inset: '15%', animationDuration: '12s' }} viewBox="0 0 200 200">
        <polygon
          points="100,10 180,55 180,145 100,190 20,145 20,55"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-primary/60 animate-spin"
          style={{ animationDuration: '10s' }}
        />
      </svg>
      
      <svg className="absolute animate-spin" style={{ inset: '30%', animationDuration: '8s', animationDirection: 'reverse' }} viewBox="0 0 200 200">
        <polygon
          points="100,10 180,55 180,145 100,190 20,145 20,55"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-primary"
        />
      </svg>
      
      {/* Center core */}
      <div className="absolute inset-[40%] flex items-center justify-center">
        <div className="w-full h-full rounded-full bg-primary/20 blur-md animate-pulse" style={{ animationDuration: '2s' }} />
        <div className="absolute w-1/2 h-1/2 rounded-full bg-primary/40 blur-sm animate-pulse" style={{ animationDuration: '1.5s' }} />
        <div className="absolute w-1/4 h-1/4 rounded-full bg-primary" />
      </div>
      
      {/* Corner accents */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-4 bg-gradient-to-b from-primary to-transparent" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-px h-4 bg-gradient-to-t from-primary to-transparent" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 h-px w-4 bg-gradient-to-r from-primary to-transparent" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 h-px w-4 bg-gradient-to-l from-primary to-transparent" />
    </div>
  )
}

// Chevron icon for navigation
export function ChevronRight({ className }: { className?: string }) {
  return (
    <svg 
      className={cn('w-4 h-4', className)} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

// Status indicator dot
export function StatusDot({ status, className }: { status: 'running' | 'stopped' | 'none'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block w-2 h-2 rounded-full',
        status === 'running' && 'bg-primary animate-pulse',
        status === 'stopped' && 'bg-muted-foreground',
        status === 'none' && 'bg-muted-foreground/50 border border-muted-foreground/30',
        className
      )}
    />
  )
}

// Loading status text with typewriter effect
export function LoadingStatus({ className }: { className?: string }) {
  const statuses = [
    'ANALYZING REQUEST...',
    'DESIGNING ARCHITECTURE...',
    'GENERATING COMPONENTS...',
    'COMPILING MODULES...',
    'ASSEMBLING PROJECT...',
  ]
  
  return (
    <div className={cn('font-display text-xs uppercase tracking-widest text-primary', className)}>
      <div className="animate-pulse">
        {statuses.map((status, i) => (
          <div 
            key={status}
            className="opacity-0 animate-fade-in"
            style={{ 
              animationDelay: `${i * 2}s`,
              animationDuration: '0.5s',
              animationFillMode: 'forwards'
            }}
          >
            {'> '}{status}
          </div>
        ))}
      </div>
    </div>
  )
}
