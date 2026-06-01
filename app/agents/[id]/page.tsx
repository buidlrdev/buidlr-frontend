'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel, HudBadge, StatusDot, HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface AgentLog {
  level: 'info' | 'warn' | 'error' | 'trade'
  message: string
  timestamp: string
  txHash?: string
}

interface AgentTransaction {
  id: string
  type: 'BUY' | 'SELL' | 'TRANSFER'
  amount: string
  asset: string
  status: 'PENDING' | 'CONFIRMED' | 'FAILED'
  timestamp: string
  txHash: string
}

interface Agent {
  id: string
  name: string
  description?: string
  status: 'RUNNING' | 'PAUSED' | 'DRAFT' | 'ERROR' | 'STOPPED'
  runtime?: string
  creditsUsed?: number
  transactionCount?: number
  config?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export default function AgentDetailPage() {
  const router = useRouter()
  const params = useParams()
  const agentId = params.id as string
  const { isAuthenticated, isLoading, getAccessToken } = useAuth()
  
  const [agent, setAgent] = useState<Agent | null>(null)
  const [agentLoading, setAgentLoading] = useState(true)
  const [logs, setLogs] = useState<AgentLog[]>([])
  const [transactions, setTransactions] = useState<AgentTransaction[]>([])
  const [autoScroll, setAutoScroll] = useState(true)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const logsContainerRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (!isAuthenticated) return

    async function loadAgent() {
      try {
        const token = await getAccessToken()
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        const data = await res.json()
        if (data.success && data.data) {
          setAgent(data.data)
          if (data.data.logs) setLogs(data.data.logs)
          if (data.data.transactions) setTransactions(data.data.transactions)
        }
      } catch (err) {
        console.error('Failed to load agent:', err)
      } finally {
        setAgentLoading(false)
      }
    }

    loadAgent()
  }, [isAuthenticated, agentId, getAccessToken])

  // WebSocket connection for real-time logs
  useEffect(() => {
    if (!isAuthenticated || !agentId) return

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'
    wsRef.current = new WebSocket(wsUrl)

    wsRef.current.onopen = () => {
      wsRef.current?.send(JSON.stringify({ type: 'join_agent', agentId }))
    }

    wsRef.current.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.type === 'agent_log' && msg.agentId === agentId) {
        setLogs(prev => [
          { level: msg.level, message: msg.message, timestamp: msg.timestamp, txHash: msg.txHash },
          ...prev
        ].slice(0, 200))
      }
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.send(JSON.stringify({ type: 'leave_agent' }))
        wsRef.current.close()
      }
    }
  }, [isAuthenticated, agentId])

  // Auto-scroll logs
  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  // Handle scroll to pause auto-scroll
  const handleScroll = useCallback(() => {
    if (!logsContainerRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = logsContainerRef.current
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
    setAutoScroll(isAtBottom)
  }, [])

  const handlePause = async () => {
    try {
      const token = await getAccessToken()
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}/pause`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (agent) setAgent({ ...agent, status: 'PAUSED' })
    } catch (err) {
      console.error('Failed to pause agent:', err)
    }
  }

  const handleResume = async () => {
    try {
      const token = await getAccessToken()
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}/resume`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (agent) setAgent({ ...agent, status: 'RUNNING' })
    } catch (err) {
      console.error('Failed to resume agent:', err)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this agent permanently?')) return
    try {
      const token = await getAccessToken()
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${agentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      router.push('/agents')
    } catch (err) {
      console.error('Failed to delete agent:', err)
    }
  }

  if (isLoading || agentLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <HexSpinner size={60} />
      </div>
    )
  }

  if (!agent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground font-display text-sm uppercase tracking-wider">Agent not found</p>
          <Link href="/agents" className="text-primary hover:underline text-xs mt-4 inline-block">
            Back to Agents
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/agents" className="text-muted-foreground hover:text-foreground">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg uppercase tracking-widest">{agent.name}</h1>
                <div className={cn('w-2 h-2 rounded-full flex-shrink-0', agent.status === 'RUNNING' ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground')}>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{agent.status}</p>
            </div>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* Stats + Config */}
          <div className="lg:col-span-1 space-y-4">
            <HudPanel>
              <div className="space-y-3">
                <h3 className="font-display text-xs uppercase tracking-wider text-muted-foreground">Stats</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <span className="text-foreground font-mono">{agent.status}</span>
                  </div>
                  {agent.runtime && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Runtime:</span>
                      <span className="text-foreground font-mono">{agent.runtime}</span>
                    </div>
                  )}
                  {agent.creditsUsed !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Credits:</span>
                      <span className="text-foreground font-mono">{agent.creditsUsed.toFixed(2)}</span>
                    </div>
                  )}
                  {agent.transactionCount !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Transactions:</span>
                      <span className="text-foreground font-mono">{agent.transactionCount}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-border my-4" />

              <div className="space-y-3">
                <h3 className="font-display text-xs uppercase tracking-wider text-muted-foreground">Controls</h3>
                <div className="space-y-2">
                  {agent.status === 'RUNNING' && (
                    <button
                      onClick={handlePause}
                      className="w-full px-3 py-2 text-xs font-display uppercase tracking-wider text-yellow-400 border border-yellow-400/30 hover:bg-yellow-400/10 transition-colors"
                    >
                      Pause
                    </button>
                  )}
                  {agent.status === 'PAUSED' && (
                    <button
                      onClick={handleResume}
                      className="w-full px-3 py-2 text-xs font-display uppercase tracking-wider text-green-400 border border-green-400/30 hover:bg-green-400/10 transition-colors"
                    >
                      Resume
                    </button>
                  )}
                  <button
                    onClick={handleDelete}
                    className="w-full px-3 py-2 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </HudPanel>
          </div>

          {/* Live Logs */}
          <div className="lg:col-span-2">
            <HudPanel>
              <h3 className="font-display text-xs uppercase tracking-wider text-muted-foreground mb-3">Live Logs</h3>
              <div
                ref={logsContainerRef}
                onScroll={handleScroll}
                className="bg-background/50 border border-border h-96 overflow-y-auto font-mono text-xs space-y-1"
              >
                {logs.length === 0 ? (
                  <div className="p-3 text-muted-foreground text-center">No logs yet</div>
                ) : (
                  logs.map((log, i) => <LogEntry key={i} log={log} />)
                )}
                <div ref={logsEndRef} />
              </div>
            </HudPanel>
          </div>
        </div>

        {/* Transactions */}
        {transactions.length > 0 && (
          <HudPanel>
            <h3 className="font-display text-xs uppercase tracking-wider text-muted-foreground mb-3">Transactions</h3>
            <div className="space-y-2">
              {transactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-2 bg-background/50 border border-border/50 text-xs">
                  <div className="flex items-center gap-3 flex-1">
                    <span className="font-display uppercase tracking-wider text-primary">{tx.type}</span>
                    <span className="text-muted-foreground">{tx.amount} {tx.asset}</span>
                    <HudBadge variant={tx.status === 'CONFIRMED' ? 'success' : tx.status === 'FAILED' ? 'error' : 'default'}>
                      {tx.status}
                    </HudBadge>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">{new Date(tx.timestamp).toLocaleTimeString()}</span>
                    <a
                      href={`https://etherscan.io/tx/${tx.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {tx.txHash.slice(0, 10)}...
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </HudPanel>
        )}
      </div>
    </div>
  )
}

function LogEntry({ log }: { log: AgentLog }) {
  const colors = {
    info: 'text-foreground',
    warn: 'text-yellow-400',
    error: 'text-destructive',
    trade: 'text-primary'
  }

  const icons = {
    info: 'ℹ',
    warn: '⚠',
    error: '✕',
    trade: '⚡'
  }

  return (
    <div className="flex items-start gap-3 py-1 px-3 hover:bg-muted/10">
      <span className="text-muted-foreground w-20 flex-shrink-0">
        {new Date(log.timestamp).toLocaleTimeString()}
      </span>
      <span className={cn('w-5 flex-shrink-0', colors[log.level])}>
        {icons[log.level]}
      </span>
      <span className={colors[log.level]}>{log.message}</span>
      {log.txHash && (
        <a href={`https://etherscan.io/tx/${log.txHash}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline ml-auto flex-shrink-0">
          {log.txHash.slice(0, 10)}...
        </a>
      )}
    </div>
  )
}
