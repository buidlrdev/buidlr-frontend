'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useChat } from '@/contexts/ChatContext'
import { useRouter } from 'next/navigation'
import { AgentChatPanel } from '@/components/agents/AgentChatPanel'
import { AgentCodePanel } from '@/components/agents/AgentCodePanel'
import { cn } from '@/lib/utils'

export function AgentBuilderInterface() {
  const { getAccessToken } = useAuth()
  const { createSession, joinSession, currentSession, sessions, isConnected, clearState } = useChat()
  const router = useRouter()
  const [chatWidth, setChatWidth] = useState(50)
  const [activePanel, setActivePanel] = useState<'chat' | 'code'>('chat')
  const isDragging = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const hasCreatedSession = useRef(false)

  // Auto-create a dedicated agent session on mount
  useEffect(() => {
    if (!isConnected || hasCreatedSession.current) return

    const init = async () => {
      hasCreatedSession.current = true
      // Clear any app builder state
      clearState()
      // Create dedicated AGENT session
      const sessionId = await createSession('agent', 'Agent Builder Session')
      // Join the session so it becomes currentSession
      if (sessionId) {
        joinSession(sessionId)
      }
    }
    init()
  }, [isConnected, createSession, joinSession, clearState])

  // Cleanup: clear state when leaving agent builder
  useEffect(() => {
    return () => {
      clearState()
    }
  }, [])

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const pct = ((e.clientX - rect.left) / rect.width) * 100
      setChatWidth(Math.min(75, Math.max(25, pct)))
    }

    const handleMouseUp = () => {
      isDragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [])

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col overflow-hidden bg-background">

      {/* Agent Builder Header — distinct from app builder */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-warning/20 bg-warning/[0.03] flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/agents')} className="text-muted-foreground hover:text-foreground transition-colors" title="Back to agents">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
            <h1 className="font-display text-sm uppercase tracking-widest text-warning">Agent Builder</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground font-mono px-2 py-1 border border-border bg-card">
            AI will generate autonomous agent code
          </span>
        </div>
      </div>

      {/* Info banner */}
      <div className="px-4 py-2 bg-card/50 border-b border-border text-xs text-muted-foreground flex items-center gap-2 flex-shrink-0">
        <svg className="w-4 h-4 text-warning flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Describe what your agent should do. AI will generate autonomous code that runs 24/7 on the blockchain. You can deploy, pause, and monitor it from the Agents dashboard.
      </div>

      {/* Mobile tabs */}
      <div className="lg:hidden flex border-b border-border bg-card flex-shrink-0">
        <button
          onClick={() => setActivePanel('chat')}
          className={cn(
            'flex-1 py-3 text-xs font-display uppercase tracking-widest border-b-2 transition-colors',
            activePanel === 'chat' ? 'text-warning border-warning' : 'text-muted-foreground border-transparent'
          )}
        >
          Describe Agent
        </button>
        <button
          onClick={() => setActivePanel('code')}
          className={cn(
            'flex-1 py-3 text-xs font-display uppercase tracking-widest border-b-2 transition-colors',
            activePanel === 'code' ? 'text-warning border-warning' : 'text-muted-foreground border-transparent'
          )}
        >
          Agent Code
        </button>
      </div>

      {/* Desktop: resizable panels */}
      <div ref={containerRef} className="hidden lg:flex flex-1 overflow-hidden">
        <div style={{ width: `${chatWidth}%` }} className="flex flex-col h-full overflow-hidden">
          <AgentChatPanel />
        </div>

        <div
          onMouseDown={handleDragStart}
          className="w-1.5 flex-shrink-0 bg-border hover:bg-warning/40 cursor-col-resize transition-colors relative group"
        >
          <div className="absolute inset-y-0 -left-1 -right-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-0.5 h-10 bg-warning/60 rounded-full" />
          </div>
        </div>

        <div style={{ width: `${100 - chatWidth}%` }} className="flex flex-col h-full overflow-hidden">
          <AgentCodePanel />
        </div>
      </div>

      {/* Mobile: tab panels */}
      <div className={cn('lg:hidden flex-1 overflow-hidden', activePanel === 'chat' ? 'flex flex-col' : 'hidden')}>
        <AgentChatPanel />
      </div>
      <div className={cn('lg:hidden flex-1 overflow-hidden', activePanel === 'code' ? 'flex flex-col' : 'hidden')}>
        <AgentCodePanel />
      </div>
    </div>
  )
}
