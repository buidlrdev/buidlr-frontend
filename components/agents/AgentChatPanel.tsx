'use client'

import { useState, useEffect, useRef } from 'react'
import { useChat } from '@/contexts/ChatContext'
import { useAuth } from '@/contexts/AuthContext'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { BuildingAnimation } from '@/components/chat/BuildingAnimation'
import { cn } from '@/lib/utils'

const EXAMPLE_PROMPTS = [
  { emoji: '📈', text: 'Monitor ETH price and buy when it drops below $2000' },
  { emoji: '💸', text: 'Auto-send 100 USDC to my team wallet every Friday' },
  { emoji: '🐋', text: 'Watch for whale transfers over 100 ETH and alert me' },
  { emoji: '⛽', text: 'Monitor gas prices and execute my pending tx when gas is low' },
]

export function AgentChatPanel() {
  const { currentSession, messages, sendMessage, isStreaming, streamingContent, streamingFiles } = useChat()
  const { getAccessToken } = useAuth()
  const [input, setInput] = useState('')
  const [selectedProvider, setSelectedProvider] = useState('anthropic')
  const [selectedModel, setSelectedModel] = useState('claude-sonnet-4-6')
  const [useOwnKey, setUseOwnKey] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const handleSend = () => {
    if (!input.trim() || isStreaming || !currentSession) return
    sendMessage(input, selectedProvider, selectedModel, useOwnKey)
    setInput('')
  }

  const handleExampleClick = (text: string) => {
    setInput(text)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Empty state with examples */}
        {messages.length === 0 && !isStreaming && (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="text-center mb-8">
              <span className="text-4xl mb-4 block">🤖</span>
              <h2 className="font-display text-lg uppercase tracking-wider mb-2">Describe Your Agent</h2>
              <p className="text-xs text-muted-foreground max-w-md">
                Tell the AI what your agent should do. It will generate autonomous code that monitors the blockchain and executes actions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg w-full">
              {EXAMPLE_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleExampleClick(prompt.text)}
                  className="p-3 bg-card border border-border hover:border-warning/30 transition-all text-left text-xs text-muted-foreground hover:text-foreground group"
                >
                  <span className="text-lg mr-2">{prompt.emoji}</span>
                  <span className="group-hover:text-warning transition-colors">{prompt.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat messages */}
        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} isStreaming={false} />
        ))}

        {/* Streaming */}
        {isStreaming && (
          <div className="space-y-4">
            <BuildingAnimation isActive={!streamingContent} />
            {streamingContent && (
              <MessageBubble
                message={{
                  id: 'streaming',
                  role: 'assistant',
                  content: streamingContent,
                  files: streamingFiles,
                  timestamp: new Date(),
                }}
                isStreaming
              />
            )}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-border bg-card p-4 flex-shrink-0">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSend()
            }}
            placeholder="Describe what your agent should do..."
            rows={2}
            className="flex-1 bg-background border border-border px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-warning focus:outline-none resize-none"
            disabled={isStreaming || !currentSession}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming || !currentSession}
            className="px-4 bg-warning text-warning-foreground font-display text-xs uppercase tracking-wider hover:bg-warning/90 disabled:opacity-50 transition-colors self-end h-12"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-4 mt-2 text-xs flex-wrap">
          <span className="text-muted-foreground font-display uppercase tracking-wider">Provider:</span>
          <select
            value={selectedProvider}
            onChange={e => setSelectedProvider(e.target.value)}
            disabled={!useOwnKey}
            className={cn('bg-background border border-border px-2 py-1 text-xs', !useOwnKey && 'opacity-50')}
          >
            <option value="anthropic">Anthropic</option>
          </select>
          <span className="text-muted-foreground font-display uppercase tracking-wider">Model:</span>
          <select
            value={selectedModel}
            onChange={e => setSelectedModel(e.target.value)}
            disabled={!useOwnKey}
            className={cn('bg-background border border-border px-2 py-1 text-xs', !useOwnKey && 'opacity-50')}
          >
            <option value="claude-sonnet-4-6">claude-sonnet-4-6</option>
          </select>
          <div className="flex items-center gap-3 ml-auto">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={!useOwnKey} onChange={() => setUseOwnKey(false)} className="accent-warning" />
              <span className="text-muted-foreground">Buidlr AI</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="radio" checked={useOwnKey} onChange={() => setUseOwnKey(true)} className="accent-warning" />
              <span className="text-muted-foreground">My key</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
