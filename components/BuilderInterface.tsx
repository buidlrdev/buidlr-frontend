'use client'

import { useState, useRef, useCallback } from 'react'
import { useChat } from '@/contexts/ChatContext'
import { SessionSidebar } from '@/components/sidebar/SessionSidebar'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { PreviewPanel } from '@/components/preview/PreviewPanel'
import { cn } from '@/lib/utils'

export function BuilderInterface() {
  const { currentSession } = useChat()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activePanel, setActivePanel] = useState<'chat' | 'preview'>('chat')
  const [chatWidth, setChatWidth] = useState(50)
  const isDragging = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const newWidth = ((e.clientX - rect.left) / rect.width) * 100
      setChatWidth(Math.min(80, Math.max(20, newWidth)))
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
    <div className="h-[calc(100vh-3.5rem)] flex overflow-hidden bg-background relative">

      {/* ===== DESKTOP SIDEBAR (collapsible) ===== */}
      <aside
        className={cn(
          'hidden lg:flex flex-col flex-shrink-0 border-r border-border bg-card overflow-y-auto transition-all duration-300',
          sidebarOpen ? 'w-60' : 'w-0 overflow-hidden'
        )}
      >
        <SessionSidebar />
      </aside>

      {/* Sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className={cn(
          'hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 z-30 w-5 h-10 bg-card border border-border border-l-0 rounded-r hover:bg-muted/50 transition-all duration-300',
        )}
        style={{ left: sidebarOpen ? '240px' : '0px' }}
        title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
      >
        <svg
          className={cn('w-3 h-3 text-muted-foreground transition-transform duration-300', !sidebarOpen && 'rotate-180')}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* ===== MOBILE SIDEBAR (overlay) ===== */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-card border-r border-border z-50 overflow-y-auto">
            <SessionSidebar onClose={() => setSidebarOpen(false)} />
          </aside>
        </div>
      )}

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Mobile tab bar */}
        <div className="lg:hidden flex border-b border-border bg-card flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-3 text-muted-foreground hover:text-foreground border-r border-border"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            onClick={() => setActivePanel('chat')}
            className={cn(
              'flex-1 py-3 text-xs font-display uppercase tracking-widest border-b-2 transition-colors',
              activePanel === 'chat' ? 'text-primary border-primary' : 'text-muted-foreground border-transparent'
            )}
          >
            Chat
          </button>
          <button
            onClick={() => setActivePanel('preview')}
            className={cn(
              'flex-1 py-3 text-xs font-display uppercase tracking-widest border-b-2 transition-colors',
              activePanel === 'preview' ? 'text-primary border-primary' : 'text-muted-foreground border-transparent'
            )}
          >
            Preview
          </button>
        </div>

        {/* ===== DESKTOP: Side-by-side resizable panels ===== */}
        <div ref={containerRef} className="hidden lg:flex flex-1 overflow-hidden">
          {/* Chat */}
          <div style={{ width: `${chatWidth}%` }} className="flex flex-col h-full overflow-hidden">
            <ChatPanel />
          </div>

          {/* Drag handle */}
          <div
            onMouseDown={handleDragStart}
            className="w-1.5 flex-shrink-0 bg-border hover:bg-primary/40 cursor-col-resize transition-colors relative group"
          >
            <div className="absolute inset-y-0 -left-1 -right-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-0.5 h-10 bg-primary/60 rounded-full" />
            </div>
          </div>

          {/* Preview */}
          <div style={{ width: `${100 - chatWidth}%` }} className="flex flex-col h-full overflow-hidden">
            <PreviewPanel />
          </div>
        </div>

        {/* ===== MOBILE: Tab-based panels ===== */}
        <div className={cn('lg:hidden flex-1 overflow-hidden', activePanel === 'chat' ? 'flex flex-col' : 'hidden')}>
          <ChatPanel />
        </div>
        <div className={cn('lg:hidden flex-1 overflow-hidden', activePanel === 'preview' ? 'flex flex-col' : 'hidden')}>
          <PreviewPanel />
        </div>
      </div>
    </div>
  )
}
