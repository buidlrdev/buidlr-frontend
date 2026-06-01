'use client'

import { type Message, type FileChange } from '@/contexts/ChatContext'
import { FileCard } from './FileCard'
import { HudPanel, HudBadge } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

// Strip <buidlr-file> tags from content — they're already shown as file cards
function stripBuidlrFileTags(content: string): string {
  return content
    .replace(/<buidlr-file[^>]*>[\s\S]*?<\/buidlr-file>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

interface MessageBubbleProps {
  message: Message
  isStreaming?: boolean
}

export function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[85%] lg:max-w-[75%]', isUser ? 'order-2' : 'order-1')}>
        {isUser ? (
          <UserMessage content={message.content} />
        ) : (
          <AssistantMessage 
            message={message} 
            isStreaming={isStreaming} 
          />
        )}
      </div>
    </div>
  )
}

function UserMessage({ content }: { content: string }) {
  return (
    <div 
      className="bg-muted/50 px-4 py-3 text-foreground"
      style={{
        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
      }}
    >
      <p className="whitespace-pre-wrap text-sm">{content}</p>
    </div>
  )
}

function AssistantMessage({ message, isStreaming }: { message: Message; isStreaming: boolean }) {
  // Strip file tags from display content (don't strip while streaming - tags may be incomplete)
  const displayContent = isStreaming 
    ? message.content 
    : stripBuidlrFileTags(message.content)

  return (
    <div className="space-y-3">
      <HudPanel className="p-4">
        {/* Content */}
        {displayContent && (
          <div className="prose prose-invert prose-sm max-w-none">
            <p className="whitespace-pre-wrap text-sm text-foreground/90">
              {displayContent}
              {isStreaming && <span className="animate-pulse text-primary">_</span>}
            </p>
          </div>
        )}

        {/* File cards */}
        {message.files && message.files.length > 0 && (
          <div className="mt-4 space-y-2">
            {message.files.map((file, index) => (
              <FileCard key={`${file.path}-${index}`} file={file} />
            ))}
          </div>
        )}
      </HudPanel>

      {/* Credits consumed - show after streaming is done */}
      {!isStreaming && message.credits !== undefined && message.credits > 0 && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono px-2">
          <span className="flex items-center gap-1">
            <svg className="w-3 h-3 text-primary" fill="currentColor" viewBox="0 0 24 24">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {message.credits.toFixed(2)} credits
          </span>
        </div>
      )}
    </div>
  )
}
