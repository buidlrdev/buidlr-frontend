'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { useChat, type Session } from '@/contexts/ChatContext'
import { HudPanel, StatusDot, ChevronRight } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface SessionSidebarProps {
  onClose?: () => void
}

export function SessionSidebar({ onClose }: SessionSidebarProps) {
  const { getAccessToken } = useAuth()
  const { 
    sessions, 
    currentSession, 
    createSession, 
    joinSession, 
    isConnected,
    fetchSessions,
  } = useChat()
  
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const editInputRef = useRef<HTMLInputElement>(null)

  // Focus input when editing starts
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus()
      editInputRef.current.select()
    }
  }, [editingId])

  const startRename = (session: Session, e?: React.MouseEvent) => {
    e?.stopPropagation()
    setEditingId(session.id)
    setEditValue(session.title || '')
  }

  const cancelRename = () => {
    setEditingId(null)
    setEditValue('')
  }

  const submitRename = async (sessionId: string) => {
    if (!editValue.trim()) {
      cancelRename()
      return
    }

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ name: editValue.trim() }),
      })
      const data = await res.json()

      if (data.success) {
        // Refetch app sessions to get the updated name
        await fetchSessions('app')
      }
    } catch (err) {
      console.error('Failed to rename session:', err)
    } finally {
      setEditingId(null)
      setEditValue('')
    }
  }

  const handleNewSession = async () => {
    const sessionId = await createSession('app')
    if (sessionId) {
      joinSession(sessionId)
    }
  }

  const handleSelectSession = (session: Session) => {
    joinSession(session.id)
    onClose?.()
  }

  // Format relative time
  const formatRelativeTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - new Date(date).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  return (
    <div className="h-full flex flex-col w-full">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="font-display text-sm uppercase tracking-widest text-foreground">
          Sessions
        </h2>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close sidebar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* New Session button */}
      <div className="p-3">
        <button
          onClick={handleNewSession}
          disabled={!isConnected}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-4 py-2.5',
            'bg-primary/10 hover:bg-primary/20 text-primary',
            'font-display text-xs uppercase tracking-wider',
            'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          )}
          style={{
            clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
          }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Session
        </button>
      </div>

      {/* Sessions list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {sessions.length === 0 ? (
          <div className="text-center py-8">
            <Image src="/logo.png" alt="" width={40} height={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm text-muted-foreground">
              No sessions yet.
            </p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Create one to start building.
            </p>
          </div>
        ) : (
          sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              isActive={currentSession?.id === session.id}
              onClick={() => handleSelectSession(session)}
              formatRelativeTime={formatRelativeTime}
              isEditing={editingId === session.id}
              editValue={editValue}
              editInputRef={editInputRef}
              onEditValueChange={setEditValue}
              onStartRename={(e) => startRename(session, e)}
              onSubmitRename={() => submitRename(session.id)}
              onCancelRename={cancelRename}
            />
          ))
        )}
      </div>

      {/* Connection status */}
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2 text-xs">
          <span className={cn(
            'w-2 h-2 rounded-full',
            isConnected ? 'bg-primary animate-pulse' : 'bg-destructive'
          )} />
          <span className="text-muted-foreground">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>
    </div>
  )
}

interface SessionCardProps {
  session: Session
  isActive: boolean
  onClick: () => void
  formatRelativeTime: (date: Date) => string
  isEditing: boolean
  editValue: string
  editInputRef: React.RefObject<HTMLInputElement | null>
  onEditValueChange: (value: string) => void
  onStartRename: (e?: React.MouseEvent) => void
  onSubmitRename: () => void
  onCancelRename: () => void
}

function SessionCard({ 
  session, 
  isActive, 
  onClick, 
  formatRelativeTime,
  isEditing,
  editValue,
  editInputRef,
  onEditValueChange,
  onStartRename,
  onSubmitRename,
  onCancelRename,
}: SessionCardProps) {
  return (
    <div
      onClick={isEditing ? undefined : onClick}
      className={cn(
        'w-full text-left p-3 transition-colors group cursor-pointer',
        'hover:bg-muted/50',
        isActive && 'bg-primary/10 border-primary/30',
        !isActive && 'border-transparent'
      )}
      style={{
        clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))'
      }}
    >
      <div className="flex items-start gap-2">
        <StatusDot status={session.status} className="mt-1.5" />
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              ref={editInputRef}
              type="text"
              value={editValue}
              onChange={e => onEditValueChange(e.target.value)}
              onBlur={onSubmitRename}
              onKeyDown={e => {
                if (e.key === 'Enter') onSubmitRename()
                if (e.key === 'Escape') onCancelRename()
              }}
              onClick={e => e.stopPropagation()}
              className="w-full bg-background border border-primary px-2 py-0.5 text-sm text-foreground focus:outline-none"
              maxLength={150}
            />
          ) : (
            <div className="flex items-center gap-1">
              <p
                className={cn(
                  'text-sm font-medium truncate flex-1',
                  isActive ? 'text-primary' : 'text-foreground group-hover:text-primary'
                )}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  onStartRename()
                }}
              >
                {session.title}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onStartRename(e)
                }}
                className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-primary transition-all flex-shrink-0"
                title="Rename"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
              </button>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">
            {formatRelativeTime(session.lastActivity)}
          </p>
        </div>
        <ChevronRight className={cn(
          'w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity',
          isActive && 'opacity-100 text-primary'
        )} />
      </div>
    </div>
  )
}
