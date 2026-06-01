'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useChat } from '@/contexts/ChatContext'
import { useCredits } from '@/contexts/CreditsContext'
import { fetchProviders, type Provider } from '@/lib/api'
import { HudPanel } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

export function ChatInput() {
  const { getAccessToken } = useAuth()
  const { sendMessage, isStreaming, currentSession, isConnected } = useChat()
  const { balance } = useCredits()
  const [message, setMessage] = useState('')
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedProvider, setSelectedProvider] = useState('anthropic')
  const [selectedModel, setSelectedModel] = useState('claude-sonnet-4-6')
  const [useOwnKey, setUseOwnKey] = useState(false)
  const [savedKeys, setSavedKeys] = useState<{ provider: string; id: string }[]>([])
  const [keysLoaded, setKeysLoaded] = useState(false)
  const [showNoCreditModal, setShowNoCreditModal] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Fetch providers on mount
  useEffect(() => {
    async function loadProviders() {
      try {
        const res = await fetchProviders()
        if (res.success && res.data) {
          // Backend returns data.data as array directly with displayName
          const providersList = Array.isArray(res.data) ? res.data : []
          setProviders(providersList)
          // Set defaults
          if (providersList.length > 0) {
            const defaultProvider = providersList.find(p => p.id === 'anthropic') || providersList[0]
            setSelectedProvider(defaultProvider.id)
            setSelectedModel(defaultProvider.defaultModel || defaultProvider.models[0] || 'claude-sonnet-4-6')
          }
        }
      } catch (error) {
        console.error('Failed to fetch providers:', error)
        // Set defaults on error
        setProviders([
          { id: 'anthropic', displayName: 'Anthropic', name: 'Anthropic', defaultModel: 'claude-sonnet-4-6', models: ['claude-sonnet-4-6', 'claude-opus-4-6'] },
          { id: 'openai', displayName: 'OpenAI', name: 'OpenAI', defaultModel: 'gpt-4', models: ['gpt-4', 'gpt-3.5-turbo'] },
        ])
      }
    }
    loadProviders()
  }, [])

  // Fetch user's saved API keys on mount
  useEffect(() => {
    async function fetchKeys() {
      const token = await getAccessToken()
      if (!token) return

      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/keys`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
        const data = await res.json()
        if (data.success) {
          const keys = Array.isArray(data.data) ? data.data : data.data?.keys || []
          setSavedKeys(keys.map((k: { provider: string; id: string }) => ({ provider: k.provider, id: k.id })))
        }
      } catch (err) {
        console.error('Failed to fetch keys:', err)
      } finally {
        setKeysLoaded(true)
      }
    }
    fetchKeys()
  }, [getAccessToken])

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
    }
  }, [message])

  // Get current provider's models
  const currentProvider = providers.find(p => p.id === selectedProvider)
  const models = currentProvider?.models || []

  // When using Buidlr AI (not own key), lock to Anthropic + claude-sonnet-4-6
  const isUsingBuidlrAI = !useOwnKey
  const effectiveProvider = isUsingBuidlrAI ? 'anthropic' : selectedProvider
  const effectiveModel = isUsingBuidlrAI ? 'claude-sonnet-4-6' : selectedModel

  // Check if user has a key for the selected provider
  const hasKeyForProvider = savedKeys.some(k => k.provider === selectedProvider)
  const hasAnyKey = savedKeys.length > 0

  // Determine warning message
  const keyWarning = (() => {
    if (isUsingBuidlrAI) return null  // No warning needed for Buidlr AI
    if (!keysLoaded) return null  // Still loading
    if (!hasAnyKey) return 'No API keys saved. Go to Settings → API Keys to add one.'
    if (!hasKeyForProvider) return `No API key found for ${selectedProvider}. Switch provider or add a key in Settings.`
    return null
  })()

  // Disable send when using own key but no valid key, or using Buidlr AI with no credits
  const canSend = (!useOwnKey && balance > 0) || (useOwnKey && hasKeyForProvider && keysLoaded)

  // Update model when provider changes
  useEffect(() => {
    if (currentProvider) {
      setSelectedModel(currentProvider.defaultModel || currentProvider.models[0] || '')
    }
  }, [selectedProvider, currentProvider])

  const handleSubmit = () => {
    if (!message.trim() || isStreaming || !currentSession || !canSend) return
    
    // Check credits if using Buidlr AI
    if (!useOwnKey && balance <= 0) {
      setShowNoCreditModal(true)
      return
    }
    
    sendMessage(message.trim(), effectiveProvider, effectiveModel, useOwnKey)
    setMessage('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  const isDisabled = isStreaming || !currentSession || !isConnected

  return (
    <div className="border-t border-border bg-card p-4">
      {/* Warning for missing API key */}
      {keyWarning && (
        <div className="mb-3 p-3 bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
          <svg className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <p className="text-xs text-amber-500">{keyWarning}</p>
            <a href="/settings" className="text-xs text-primary hover:underline mt-1 inline-block">
              Manage API Keys →
            </a>
          </div>
        </div>
      )}

      <HudPanel className="p-3">
        {/* Textarea */}
        <div className="flex gap-2">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={currentSession ? "Describe what you want to build..." : "Select a session first..."}
            disabled={isDisabled}
            rows={1}
            className={cn(
              'flex-1 bg-transparent resize-none text-foreground placeholder:text-muted-foreground',
              'focus:outline-none text-sm leading-relaxed',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          />
          <button
            onClick={handleSubmit}
            disabled={isDisabled || !message.trim() || !canSend}
            className={cn(
              'self-end p-2 text-primary-foreground bg-primary',
              'hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-colors'
            )}
            style={{
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))'
            }}
            aria-label="Send message"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Options row */}
        <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-border/50">
          {/* Provider selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground font-display uppercase tracking-wider">
              Provider:
            </label>
            <select
              value={effectiveProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              disabled={isDisabled || isUsingBuidlrAI}
              className={cn(
                'bg-muted/50 border border-border px-2 py-1 text-xs text-foreground focus:outline-none focus:border-primary disabled:opacity-50',
                isUsingBuidlrAI && 'cursor-not-allowed'
              )}
            >
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.displayName || provider.name || provider.id}
                </option>
              ))}
            </select>
            {/* Key status indicator when using own key */}
            {!isUsingBuidlrAI && keysLoaded && (
              <span
                className={cn(
                  'w-2 h-2 rounded-full',
                  hasKeyForProvider ? 'bg-primary' : 'bg-destructive'
                )}
                title={hasKeyForProvider ? 'Key saved' : 'No key'}
              />
            )}
          </div>

          {/* Model selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground font-display uppercase tracking-wider">
              Model:
            </label>
            <select
              value={effectiveModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              disabled={isDisabled || isUsingBuidlrAI}
              className={cn(
                'bg-muted/50 border border-border px-2 py-1 text-xs text-foreground focus:outline-none focus:border-primary disabled:opacity-50',
                isUsingBuidlrAI && 'cursor-not-allowed'
              )}
            >
              {isUsingBuidlrAI ? (
                <option value="claude-sonnet-4-6">claude-sonnet-4-6</option>
              ) : (
                models.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* API key toggle */}
          <div className="flex items-center gap-3 ml-auto">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="keySource"
                checked={!useOwnKey}
                onChange={() => setUseOwnKey(false)}
                className="accent-primary"
              />
              <span className="text-xs text-muted-foreground">Buidlr AI</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="keySource"
                checked={useOwnKey}
                onChange={() => setUseOwnKey(true)}
                className="accent-primary"
              />
              <span className="text-xs text-muted-foreground">My key</span>
            </label>
          </div>

          {/* Keyboard shortcut hint */}
          <span className="hidden sm:inline text-xs text-muted-foreground/50">
            Cmd+Enter
          </span>
        </div>
      </HudPanel>

      {/* No Credits Modal */}
      {showNoCreditModal && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={() => setShowNoCreditModal(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-card border border-border p-6 max-w-md w-full mx-4 hud-panel">
              <h3 className="font-display text-lg uppercase tracking-wider mb-2">Insufficient Credits</h3>
              <p className="text-sm text-muted-foreground mb-6">
                You have 0 credits remaining. Please purchase credits to use Buidlr AI or switch to your own API key.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setUseOwnKey(true)
                    setShowNoCreditModal(false)
                  }}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground font-display text-xs uppercase tracking-wider hover:bg-primary/90 transition-colors"
                >
                  Use My Key
                </button>
                <button
                  onClick={() => setShowNoCreditModal(false)}
                  className="flex-1 px-4 py-2 border border-border text-foreground font-display text-xs uppercase tracking-wider hover:bg-muted/30 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
