'use client'

import { useRef, useEffect, useState } from 'react'
import Image from 'next/image'
import { useChat } from '@/contexts/ChatContext'
import { useAuth } from '@/contexts/AuthContext'
import { ChatInput } from './ChatInput'
import { MessageBubble } from './MessageBubble'
import { BuildingAnimation } from './BuildingAnimation'
import { ParticleGrid, HudPanel } from '@/components/ui/hud'

interface Template {
  id: string
  name: string
  description: string
  category: string
  techTags: string[]
  previewUrl: string | null
  useCount: number
}

// Strip complete and partial <buidlr-file> tags from streaming content
function stripPartialBuidlrTags(content: string): string {
  let cleaned = content
    .replace(/<buidlr-file[^>]*>[\s\S]*?<\/buidlr-file>/g, '')  // complete tags
    .replace(/<buidlr-file[^>]*>[\s\S]*$/g, '')                  // partial with content
    .replace(/<buidlr-file[^>]*$/g, '')                          // just opening tag
  return cleaned.replace(/\n{3,}/g, '\n\n').trim()
}

export function ChatPanel() {
  const { messages, isStreaming, streamingContent, streamingFiles, currentSession, joinSession } = useChat()
  const { getAccessToken } = useAuth()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [templates, setTemplates] = useState<Template[]>([])
  const [usingTemplate, setUsingTemplate] = useState(false)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  useEffect(() => {
    async function loadTemplates() {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/templates`)
        const data = await res.json()
        if (data.success && data.data) {
          setTemplates(data.data)
        }
      } catch (error) {
        console.error('Failed to load templates:', error)
      }
    }
    loadTemplates()
  }, [])

  const getCategoryIcon = (category: string) => {
    const iconMap: Record<string, JSX.Element> = {
      landing: (
        // Globe/Website icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.75 9.75 0 100-19.5A9.75 9.75 0 0012 21zm0 0c4.296 0 7.875-2.232 7.875-5m0 0c0-1.155-1.125-2.362-3.078-3.189m0 0c1.953-.827 3.078-2.034 3.078-3.189 0-2.768-3.579-5-7.875-5s-7.875 2.232-7.875 5c0 1.155 1.125 2.362 3.078 3.189m0 0c-1.953.827-3.078 2.034-3.078 3.189m0 0c0 2.768 3.579 5 7.875 5" />
        </svg>
      ),
      dapp: (
        // Blockchain/Chain icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 8a4 4 0 100 8H4m16-8a4 4 0 110 8h3M9 12a1 1 0 11-2 0 1 1 0 012 0zm8 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
      ),
      portfolio: (
        // Briefcase/Portfolio icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.75A2.25 2.25 0 0118 21H6a2.25 2.25 0 01-2.25-2.25v-4.75m16.5 0L12 10.575M3.75 14.15L12 10.575m0 0L20.25 14.15M6 3.75h12a2.25 2.25 0 012.25 2.25v2.25H3.75V6a2.25 2.25 0 012.25-2.25z" />
        </svg>
      ),
      dashboard: (
        // Chart/Dashboard icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 6.75c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v13.5c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V6.75zm6-6c-.621 0-1.125.504-1.125 1.125v19.5c0 .621.504 1.125 1.125 1.125h2.25c.621 0 1.125-.504 1.125-1.125V1.875c0-.621-.504-1.125-1.125-1.125h-2.25z" />
        </svg>
      ),
      ecommerce: (
        // Shopping Cart icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.622 0 1.18.307 1.497.776l2.457 3.285a.75.75 0 001.06.041L7.5 6.75m0 0L5.25 9m2.25-3L9 6.75m0 0l1.005-1.338a.75.75 0 011.06-.041l2.457 3.285c.317.469.875.776 1.497.776H19.5m0 0a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5zm-16.5.5h16.5" />
        </svg>
      ),
      blog: (
        // Document/Article icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-11.581.20224a48.15.150 0 015.674-.5c4.539 0 8.74.291 11.882.817.61.054 1.118.432 1.118 1.07v5.5c0 .638-.507 1.016-1.118 1.07-3.142.526-7.343.817-11.882.817-1.923 0-3.716-.98-4.664-2.606m0 0A48.667 48.667 0 015.497 11m0 0A48.667 48.667 0 0112 20.226" />
        </svg>
      ),
      game: (
        // Gamepad icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00-.322-4.346m0 0A9.036 9.036 0 0012 3c4.478 0 8.268 2.943 9.542 7.029" />
        </svg>
      ),
      other: (
        // Box/Package icon
        <svg className="w-6 h-6 text-primary mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m0 0l-9-5.25m9 5.25v10.5m0 0l-4.5-2.25m4.5 2.25l4.5-2.25m0 0l9-5.25" />
        </svg>
      ),
    }
    return iconMap[category] || iconMap['other']
  }

  const getCategoryEmoji = (category: string): string => {
    const emojiMap: Record<string, string> = {
      landing: '🌐',
      dapp: '⛓️',
      portfolio: '👤',
      dashboard: '📊',
      ecommerce: '🛒',
      blog: '✍️',
      game: '🎮',
      other: '📦',
    }
    return emojiMap[category] || '📦'
  }

  const handleUseTemplate = async (templateId: string) => {
    try {
      const token = await getAccessToken()
      if (!token) return

      setUsingTemplate(true)
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/templates/${templateId}/use`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      })
      const data = await res.json()
      if (data.success && data.data.sessionId) {
        joinSession(data.data.sessionId)
      }
    } catch (err) {
      console.error('Failed to use template:', err)
      setUsingTemplate(false)
    }
  }

  if (!currentSession) {
    return (
      <div className="flex-1 flex items-center justify-center relative">
        <ParticleGrid className="opacity-30" />
        <div className="text-center z-10">
          <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
            Select or create a session to start building
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isStreaming && (
          <div className="flex-1 flex flex-col items-center justify-center h-full min-h-[300px]">
            <div className="text-center mb-8">
              <h2 className="font-display text-lg uppercase tracking-wider mb-2">What do you want to build?</h2>
              <p className="text-xs text-muted-foreground">Start from scratch or pick a template</p>
            </div>

            {/* Quick templates */}
            {templates.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl w-full mb-8">
                {templates.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleUseTemplate(t.id)}
                    disabled={usingTemplate}
                    className="bg-card border border-border hover:border-primary/30 transition-all p-4 text-center space-y-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-center">
                      {getCategoryIcon(t.category)}
                    </div>
                    <span className="text-xs font-display uppercase tracking-wider group-hover:text-primary transition-colors block">
                      {t.name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Or type prompt */}
            <p className="text-xs text-muted-foreground">
              Or describe what you want below ↓
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {/* Streaming message */}
        {isStreaming && (
          <div className="space-y-4">
            <BuildingAnimation isActive={streamingContent.length === 0} />
            {(streamingContent || streamingFiles.length > 0) && (
              <MessageBubble
                message={{
                  id: 'streaming',
                  role: 'assistant',
                  content: stripPartialBuidlrTags(streamingContent),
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
      <ChatInput />
    </div>
  )
}
