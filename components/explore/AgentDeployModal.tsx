'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { HexSpinner } from '@/components/ui/hud'

interface AgentDeployModalProps {
  sessionId: string
  onClose: () => void
}

export function AgentDeployModal({ sessionId, onClose }: AgentDeployModalProps) {
  const { getAccessToken } = useAuth()
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [creditLimit, setCreditLimit] = useState(100)
  const [isDeploying, setIsDeploying] = useState(false)
  const [error, setError] = useState('')

  const handleDeploy = async () => {
    if (!name.trim()) {
      setError('Agent name is required')
      return
    }

    setIsDeploying(true)
    setError('')

    try {
      const token = await getAccessToken()
      if (!token) throw new Error('Not authenticated')

      // 1. Create agent
      const createRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          sessionId,
          name: name.trim(),
          description: description.trim(),
          creditLimit: creditLimit > 0 ? creditLimit : undefined
        })
      })

      const createData = await createRes.json()
      if (!createData.success) throw new Error(createData.error || 'Failed to create agent')

      // 2. Deploy agent
      const deployRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${createData.data.id}/deploy`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      const deployData = await deployRes.json()
      if (!deployData.success) throw new Error(deployData.error || 'Failed to deploy agent')

      // 3. Redirect to agent dashboard
      router.push(`/agents/${createData.data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsDeploying(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg mx-4 bg-card border border-border p-6 space-y-5"
        onClick={e => e.stopPropagation()}
        style={{
          clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))'
        }}
      >
        <h2 className="font-display text-lg uppercase tracking-wider">Deploy as Agent</h2>
        <p className="text-xs text-muted-foreground">
          This will deploy your code as an autonomous agent running 24/7 on the network.
        </p>

        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/30 rounded">
            <p className="text-xs text-destructive">{error}</p>
          </div>
        )}

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            Agent Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g., ETH Price Monitor"
            className="w-full bg-background border border-border px-4 py-3 text-foreground text-sm focus:border-primary focus:outline-none"
            disabled={isDeploying}
          />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="What this agent does..."
            rows={2}
            className="w-full bg-background border border-border px-4 py-3 text-foreground text-sm focus:border-primary focus:outline-none resize-none"
            disabled={isDeploying}
          />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            Credit Limit (0 = unlimited)
          </label>
          <input
            type="number"
            value={creditLimit}
            onChange={e => setCreditLimit(Number(e.target.value))}
            className="w-full bg-background border border-border px-4 py-3 text-foreground text-sm focus:border-primary focus:outline-none"
            disabled={isDeploying}
            min="0"
          />
          <p className="text-[10px] text-muted-foreground mt-1">
            Runtime: 1 credit/hour • Transactions: 5 credits/tx
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={isDeploying}
            className="flex-1 py-3 bg-background border border-border font-display text-sm uppercase tracking-widest hover:bg-muted/30 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDeploy}
            disabled={isDeploying || !name.trim()}
            className="flex-1 py-3 bg-warning text-warning-foreground font-display text-sm uppercase tracking-widest hover:bg-warning/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {isDeploying && <HexSpinner size={14} />}
            {isDeploying ? 'Deploying...' : 'Deploy Agent'}
          </button>
        </div>
      </div>
    </div>
  )
}
