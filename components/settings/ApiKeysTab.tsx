'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { fetchApiKeys, addApiKey, deleteApiKey, setDefaultKey, fetchProviders, type ApiKey, type Provider } from '@/lib/api'
import { HudPanel, HudBadge, HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

export function ApiKeysTab() {
  const { getAccessToken } = useAuth()
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [newKey, setNewKey] = useState({ provider: '', key: '', label: '' })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setIsLoading(true)
    try {
      const [keysRes, providersRes] = await Promise.all([
        fetchApiKeys(getAccessToken),
        fetchProviders(),
      ])
      
      // Backend returns data.data as array directly
      if (keysRes.success && keysRes.data) {
        const keysList = Array.isArray(keysRes.data) ? keysRes.data : []
        setKeys(keysList)
      } else {
        setKeys([])
      }
      
      // Backend returns data.data as array with displayName
      if (providersRes.success && providersRes.data) {
        const providersList = Array.isArray(providersRes.data) ? providersRes.data : []
        // Map displayName to name for UI compatibility
        const mappedProviders = providersList.map(p => ({
          ...p,
          name: p.displayName || p.name || p.id,
        }))
        setProviders(mappedProviders)
        if (mappedProviders.length > 0) {
          setNewKey(prev => ({ ...prev, provider: mappedProviders[0].id }))
        }
      } else {
        // Set default providers if API fails
        setProviders([
          { id: 'openai', name: 'OpenAI', displayName: 'OpenAI', defaultModel: 'gpt-4', models: [] },
          { id: 'anthropic', name: 'Anthropic', displayName: 'Anthropic', defaultModel: 'claude-sonnet-4-6', models: [] },
          { id: 'google', name: 'Google AI', displayName: 'Google AI', defaultModel: 'gemini-pro', models: [] },
        ])
        setNewKey(prev => ({ ...prev, provider: 'openai' }))
      }
    } catch (err) {
      setError('Failed to load data')
      // Set defaults on error
      setKeys([])
      setProviders([
        { id: 'openai', name: 'OpenAI', displayName: 'OpenAI', defaultModel: 'gpt-4', models: [] },
        { id: 'anthropic', name: 'Anthropic', displayName: 'Anthropic', defaultModel: 'claude-sonnet-4-6', models: [] },
        { id: 'google', name: 'Google AI', displayName: 'Google AI', defaultModel: 'gemini-pro', models: [] },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKey.provider || !newKey.key) return

    setIsAdding(true)
    setError(null)
    try {
      const res = await addApiKey(
        { provider: newKey.provider, apiKey: newKey.key, label: newKey.label || undefined },
        getAccessToken
      )
      if (res.success) {
        setShowAddForm(false)
        setNewKey({ provider: providers[0]?.id || '', key: '', label: '' })
        loadData()
      } else {
        setError(res.error || 'Failed to add key')
      }
    } catch (err) {
      setError('Failed to add key')
    } finally {
      setIsAdding(false)
    }
  }

  const handleDelete = async (keyId: string) => {
    if (!confirm('Are you sure you want to delete this API key?')) return

    try {
      const res = await deleteApiKey(keyId, getAccessToken)
      if (res.success) {
        setKeys(keys.filter(k => k.id !== keyId))
      }
    } catch (err) {
      setError('Failed to delete key')
    }
  }

  const handleSetDefault = async (keyId: string) => {
    try {
      const res = await setDefaultKey(keyId, getAccessToken)
      if (res.success) {
        setKeys(keys.map(k => ({ ...k, isDefault: k.id === keyId })))
      }
    } catch (err) {
      setError('Failed to set default')
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <HexSpinner size={40} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <HudPanel className="p-4 border-destructive/50">
          <p className="text-sm text-destructive">{error}</p>
        </HudPanel>
      )}

      {/* Add key button/form */}
      {!showAddForm ? (
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-display text-xs uppercase tracking-wider"
          style={{
            clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
          }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add API Key
        </button>
      ) : (
        <HudPanel className="p-4">
          <form onSubmit={handleAddKey} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
                  Provider
                </label>
                <select
                  value={newKey.provider}
                  onChange={(e) => setNewKey({ ...newKey, provider: e.target.value })}
                  className="w-full bg-muted/50 border border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
                  Label (optional)
                </label>
                <input
                  type="text"
                  value={newKey.label}
                  onChange={(e) => setNewKey({ ...newKey, label: e.target.value })}
                  placeholder="My key"
                  className="w-full bg-muted/50 border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
                API Key
              </label>
              <input
                type="password"
                value={newKey.key}
                onChange={(e) => setNewKey({ ...newKey, key: e.target.value })}
                placeholder="sk-..."
                required
                className="w-full bg-muted/50 border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isAdding}
                className="px-4 py-2 bg-primary text-primary-foreground font-display text-xs uppercase tracking-wider hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {isAdding ? 'Adding...' : 'Add Key'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-muted-foreground hover:text-foreground font-display text-xs uppercase tracking-wider transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </HudPanel>
      )}

      {/* Keys list */}
      <div className="space-y-3">
        {keys.length === 0 ? (
          <HudPanel className="p-8 text-center">
            <Image src="/logo.png" alt="" width={48} height={48} className="mx-auto mb-3 opacity-20" />
            <p className="text-muted-foreground">No API keys saved yet</p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Add your own keys to use them with Buidlr
            </p>
          </HudPanel>
        ) : (
          keys.map((key) => (
            <HudPanel key={key.id} className="p-4">
              <div className="flex items-center gap-4">
                {/* Provider icon */}
                <div className="w-10 h-10 flex items-center justify-center bg-primary/10 text-primary font-display text-sm">
                  {key.provider.slice(0, 2).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {providers.find(p => p.id === key.provider)?.name || key.provider}
                    </span>
                    {key.isDefault && (
                      <HudBadge variant="success">Default</HudBadge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="font-mono">****{key.maskedKey}</span>
                    {key.label && <span>- {key.label}</span>}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {!key.isDefault && (
                    <button
                      onClick={() => handleSetDefault(key.id)}
                      className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(key.id)}
                    className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </HudPanel>
          ))
        )}
      </div>
    </div>
  )
}
