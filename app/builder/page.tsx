'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useChat } from '@/contexts/ChatContext'
import { Navbar } from '@/components/Navbar'
import { BuilderInterface } from '@/components/BuilderInterface'
import { HexSpinner } from '@/components/ui/hud'

export default function BuilderPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const { sessions, currentSession, joinSession, isConnected, fetchSessions } = useChat()
  const router = useRouter()

  // Redirect to landing if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, isLoading, router])

  // Always re-fetch app sessions when entering builder page
  useEffect(() => {
    if (isAuthenticated && isConnected) {
      fetchSessions('app')
    }
  }, [isAuthenticated, isConnected, fetchSessions])

  // Auto-join most recent app session when available
  useEffect(() => {
    if (!isAuthenticated || !isConnected) return
    
    // Only auto-join if we have sessions but no current session
    if (sessions.length > 0 && !currentSession) {
      // Join the first app session (not agent sessions)
      const appSession = sessions.find(s => s.sessionType !== 'agent') || sessions[0]
      if (appSession) {
        joinSession(appSession.id)
      }
    }
  }, [isAuthenticated, isConnected, sessions, currentSession, joinSession])

  if (isLoading || !isAuthenticated) {
    return (
      <div className="h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center bg-background">
          <div className="text-center">
            <HexSpinner size={60} className="mx-auto mb-4" />
            <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
              Loading...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col">
      <Navbar />
      <BuilderInterface />
    </div>
  )
}
