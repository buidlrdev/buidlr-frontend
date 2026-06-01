'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { HudPanel, HudBadge, HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface Agent {
  id: string
  name: string
  description: string | null
  status: 'draft' | 'running' | 'paused' | 'stopped' | 'error'
  creditsConsumed: number
  creditLimit: number
  totalSpent: number
  lastHeartbeat: string | null
  createdAt: string
}

export default function AgentsPage() {
  const { isAuthenticated, isLoading, getAccessToken } = useAuth()
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/')
  }, [isAuthenticated, isLoading, router])

  const fetchAgents = useCallback(async () => {
    const token = await getAccessToken()
    if (!token) return

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success) setAgents(data.data)
    } catch (err) {
      console.error('Failed to fetch agents:', err)
    } finally {
      setLoading(false)
    }
  }, [getAccessToken])

  useEffect(() => {
    if (isAuthenticated) fetchAgents()
  }, [isAuthenticated, fetchAgents])

  const handleAction = async (agentId: string, action: 'deploy' | 'pause' | 'resume' | 'delete') => {
    const token = await getAccessToken()
    if (!token) return

    if (action === 'delete' && !confirm('Delete this agent permanently?')) return

    const method = action === 'delete' ? 'DELETE' : 'POST'
    const url = action === 'delete'
      ? `${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}`
      : `${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}/${action}`

    try {
      await fetch(url, { method, headers: { 'Authorization': `Bearer ${token}` } })
      fetchAgents()
    } catch (err) {
      console.error(`Failed to ${action} agent:`, err)
    }
  }

  const statusConfig = {
    running: { color: 'text-primary', bg: 'bg-primary', label: 'RUNNING', dot: 'bg-primary animate-pulse' },
    paused: { color: 'text-warning', bg: 'bg-warning', label: 'PAUSED', dot: 'bg-warning' },
    draft: { color: 'text-muted-foreground', bg: 'bg-muted', label: 'DRAFT', dot: 'bg-muted-foreground' },
    stopped: { color: 'text-muted-foreground', bg: 'bg-muted', label: 'STOPPED', dot: 'bg-muted-foreground' },
    error: { color: 'text-destructive', bg: 'bg-destructive', label: 'ERROR', dot: 'bg-destructive animate-pulse' },
  }

  if (isLoading) return null

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl uppercase tracking-wider">My Agents</h1>
            <p className="text-xs text-muted-foreground mt-1">Autonomous AI agents running on-chain 24/7</p>
          </div>
          <a
            href="/agents/create"
            className="px-5 py-2.5 bg-warning text-warning-foreground font-display text-xs uppercase tracking-widest hover:bg-warning/90 transition-colors"
          >
            + Create Agent
          </a>
        </div>

        {/* Agent List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <HexSpinner size={60} />
          </div>
        ) : agents.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground font-display text-sm uppercase tracking-widest mb-4">
              No agents yet
            </p>
            <p className="text-xs text-muted-foreground mb-6">
              Create your first autonomous AI agent — describe what it should do and deploy it on-chain.
            </p>
            <a
              href="/agents/create"
              className="inline-block px-6 py-3 bg-warning text-warning-foreground font-display text-xs uppercase tracking-widest hover:bg-warning/90"
            >
              Create Your First Agent
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            {agents.map(agent => {
              const status = statusConfig[agent.status] || statusConfig.draft
              const runtime = agent.lastHeartbeat
                ? getRelativeTime(new Date(agent.lastHeartbeat))
                : null

              return (
                <HudPanel key={agent.id} className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Left: info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className={cn('w-2 h-2 rounded-full flex-shrink-0', status.dot)} />
                        <h3 className="font-display text-sm uppercase tracking-wider truncate">{agent.name}</h3>
                        <HudBadge variant={agent.status === 'running' ? 'success' : agent.status === 'error' ? 'error' : 'default'}>
                          {status.label}
                        </HudBadge>
                      </div>
                      {agent.description && (
                        <p className="text-xs text-muted-foreground ml-5 truncate">{agent.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-2 ml-5 text-[10px] text-muted-foreground font-mono">
                        <span>Credits: {agent.creditsConsumed.toFixed(2)} used</span>
                        {agent.creditLimit > 0 && <span>Limit: {agent.creditLimit}</span>}
                        {runtime && <span>Last active: {runtime}</span>}
                      </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-2 flex-shrink-0 ml-5 sm:ml-0">
                      {agent.status === 'draft' && (
                        <>
                          <button onClick={() => handleAction(agent.id, 'deploy')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider bg-warning text-warning-foreground hover:bg-warning/90 transition-colors">
                            Deploy
                          </button>
                          <button onClick={() => handleAction(agent.id, 'delete')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors">
                            Delete
                          </button>
                        </>
                      )}
                      {agent.status === 'running' && (
                        <>
                          <button onClick={() => router.push(`/agents/${agent.id}`)} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors">
                            Dashboard
                          </button>
                          <button onClick={() => handleAction(agent.id, 'pause')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-warning border border-warning/30 hover:bg-warning/10 transition-colors">
                            Pause
                          </button>
                        </>
                      )}
                      {agent.status === 'paused' && (
                        <>
                          <button onClick={() => handleAction(agent.id, 'resume')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors">
                            Resume
                          </button>
                          <button onClick={() => router.push(`/agents/${agent.id}`)} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-muted-foreground border border-border hover:bg-muted/10 transition-colors">
                            Dashboard
                          </button>
                          <button onClick={() => handleAction(agent.id, 'delete')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors">
                            Delete
                          </button>
                        </>
                      )}
                      {agent.status === 'error' && (
                        <>
                          <button onClick={() => router.push(`/agents/${agent.id}`)} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-muted-foreground border border-border hover:bg-muted/10 transition-colors">
                            View Logs
                          </button>
                          <button onClick={() => handleAction(agent.id, 'deploy')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-warning border border-warning/30 hover:bg-warning/10 transition-colors">
                            Redeploy
                          </button>
                          <button onClick={() => handleAction(agent.id, 'delete')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors">
                            Delete
                          </button>
                        </>
                      )}
                      {agent.status === 'stopped' && (
                        <button onClick={() => handleAction(agent.id, 'delete')} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors">
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </HudPanel>
              )
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}

function getRelativeTime(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return `${Math.floor(seconds / 86400)}d ago`
}
