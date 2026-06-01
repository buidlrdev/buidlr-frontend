'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Navbar } from '@/components/Navbar'
import { AgentBuilderInterface } from '@/components/agents/AgentBuilderInterface'
import { HexSpinner } from '@/components/ui/hud'

export default function CreateAgentPage() {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, isLoading, router])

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
      <AgentBuilderInterface />
    </div>
  )
}
