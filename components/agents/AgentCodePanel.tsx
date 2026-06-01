'use client'

import { useState, useEffect } from 'react'
import { useChat } from '@/contexts/ChatContext'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface FileChange {
  path: string
  action: 'create' | 'update' | 'delete'
  content: string
}

function buildFileTree(messages: any[]): FileChange[] {
  const files: Map<string, FileChange> = new Map()
  for (const msg of messages) {
    if (msg.files) {
      for (const file of msg.files) {
        if (file.action === 'delete') {
          files.delete(file.path)
        } else {
          files.set(file.path, file)
        }
      }
    }
  }
  return Array.from(files.values()).filter(f => f.action !== 'delete')
}

export function AgentCodePanel() {
  const { currentSession, messages, isStreaming } = useChat()
  const { getAccessToken } = useAuth()
  const router = useRouter()
  const [selectedFile, setSelectedFile] = useState<FileChange | null>(null)
  const [showDeployModal, setShowDeployModal] = useState(false)

  // Build file tree from messages
  const fileTree = buildFileTree(messages)

  // Reset selection on session change
  useEffect(() => {
    setSelectedFile(null)
  }, [currentSession?.id])

  // Auto-select first file when files are generated
  useEffect(() => {
    if (fileTree.length > 0 && !selectedFile) {
      setSelectedFile(fileTree[0])
    }
  }, [fileTree.length])

  const handleDeploy = () => {
    if (!currentSession || fileTree.length === 0) return
    setShowDeployModal(true)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border bg-card flex-shrink-0">
        <span className="text-xs font-display uppercase tracking-wider text-muted-foreground">
          Agent Files ({fileTree.length})
        </span>
        {fileTree.length > 0 && (
          <button
            onClick={handleDeploy}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-display uppercase tracking-wider bg-warning text-warning-foreground hover:bg-warning/90 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
            Deploy Agent
          </button>
        )}
      </div>

      {/* File list + viewer */}
      <div className="flex-1 flex overflow-hidden">
        {/* File list */}
        <div className="w-48 border-r border-border overflow-y-auto bg-card/50 flex-shrink-0">
          {fileTree.length === 0 ? (
            <div className="p-4 text-center">
              {isStreaming ? (
                <div className="space-y-2 py-4">
                  <HexSpinner size={30} className="mx-auto" />
                  <p className="text-[10px] text-warning font-display uppercase tracking-wider animate-pulse">
                    Generating agent...
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No files yet</p>
              )}
            </div>
          ) : (
            <div className="py-2">
              {fileTree.map(file => {
                const name = file.path.split('/').pop() || file.path
                const ext = name.split('.').pop()?.toLowerCase()
                const color = ext === 'js' || ext === 'ts' ? 'text-yellow-400' : ext === 'json' ? 'text-green-400' : 'text-muted-foreground'
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFile(file)}
                    className={cn(
                      'w-full text-left px-3 py-1.5 text-xs font-mono flex items-center gap-2 hover:bg-muted/30 transition-colors',
                      selectedFile?.path === file.path && 'bg-warning/10 text-warning'
                    )}
                  >
                    <span className={cn('text-[10px] font-bold w-6', color)}>
                      {ext?.toUpperCase().slice(0, 3) || '···'}
                    </span>
                    <span className="truncate">{name}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Code viewer */}
        <div className="flex-1 overflow-auto bg-background">
          {selectedFile ? (
            <pre className="p-4 text-xs font-mono leading-6 whitespace-pre-wrap break-words">
              <code>
                {selectedFile.content.split('\n').map((line: string, i: number) => (
                  <div key={i} className="flex hover:bg-muted/20">
                    <span className="w-10 text-right pr-3 text-muted-foreground select-none flex-shrink-0">{i + 1}</span>
                    <span className="flex-1">{line || ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <span className="text-4xl text-warning/20 block mb-2">🤖</span>
                <p className="text-sm text-muted-foreground">Select a file to view agent code</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deploy Agent Modal */}
      {showDeployModal && currentSession && (
        <AgentDeployModal
          sessionId={currentSession.id}
          onClose={() => setShowDeployModal(false)}
        />
      )}
    </div>
  )
}

function AgentDeployModal({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const { getAccessToken } = useAuth()
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [creditLimit, setCreditLimit] = useState(100)
  const [isDeploying, setIsDeploying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDeploy = async () => {
    if (!name.trim()) return
    setIsDeploying(true)
    setError(null)

    try {
      const token = await getAccessToken()
      if (!token) {
        setError('Not authenticated')
        setIsDeploying(false)
        return
      }

      // 1. Create agent
      const createRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId,
          name: name.trim(),
          description: description.trim() || null,
          creditLimit,
        }),
      })
      const createData = await createRes.json()
      if (!createData.success) throw new Error(createData.error || 'Failed to create agent')

      // 2. Deploy agent
      const deployRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/agents/${createData.data.id}/deploy`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const deployData = await deployRes.json()
      if (!deployData.success) throw new Error(deployData.error || 'Failed to deploy agent')

      // 3. Redirect to agent dashboard
      router.push(`/agents/${createData.data.id}`)
    } catch (err: any) {
      setError(err.message || 'Deployment failed')
    } finally {
      setIsDeploying(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg mx-4 bg-card border border-warning/20 p-6 space-y-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-warning" />
          <h2 className="font-display text-lg uppercase tracking-wider">Deploy Agent</h2>
        </div>
        <p className="text-xs text-muted-foreground">Your agent will run autonomously 24/7. You can pause or stop it anytime.</p>

        {error && <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-xs">{error}</div>}

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">Agent Name *</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="ETH Price Monitor" className="w-full bg-background border border-border px-4 py-3 text-foreground focus:border-warning focus:outline-none" maxLength={150} />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What does this agent do?" rows={2} className="w-full bg-background border border-border px-4 py-3 text-foreground focus:border-warning focus:outline-none resize-none" />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">Credit Limit (0 = unlimited)</label>
          <input type="number" value={creditLimit} onChange={e => setCreditLimit(Number(e.target.value))} min={0} className="w-full bg-background border border-border px-4 py-3 text-foreground focus:border-warning focus:outline-none" />
          <p className="text-[10px] text-muted-foreground mt-1">Agent auto-pauses when limit reached. Runtime: 1 credit/hour. Transactions: 5 credits/tx.</p>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 text-xs font-display uppercase tracking-widest text-muted-foreground border border-border hover:bg-muted/10 transition-colors">
            Cancel
          </button>
          <button onClick={handleDeploy} disabled={isDeploying || !name.trim()} className="flex-1 py-3 bg-warning text-warning-foreground font-display text-xs uppercase tracking-widest hover:bg-warning/90 disabled:opacity-50 transition-colors">
            {isDeploying ? 'Deploying...' : 'Deploy Agent'}
          </button>
        </div>
      </div>
    </div>
  )
}
