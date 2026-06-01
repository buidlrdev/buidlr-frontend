'use client'

import { useState } from 'react'
import { type FileChange } from '@/contexts/ChatContext'
import { HudPanel, HudBadge } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface FileCardProps {
  file: FileChange
}

// Get file icon based on extension
function getFileIcon(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'js':
    case 'jsx':
      return 'JS'
    case 'ts':
    case 'tsx':
      return 'TS'
    case 'css':
    case 'scss':
      return 'CSS'
    case 'html':
      return 'HTML'
    case 'json':
      return 'JSON'
    case 'md':
      return 'MD'
    default:
      return ext?.toUpperCase() || 'FILE'
  }
}

// Simple syntax highlighting
function highlightCode(code: string): string {
  // Very basic highlighting - keywords, strings, comments
  return code
    .replace(/\/\/.*/g, '<span class="syntax-comment">$&</span>')
    .replace(/\/\*[\s\S]*?\*\//g, '<span class="syntax-comment">$&</span>')
    .replace(/(["'`])(?:(?!\1)[^\\]|\\.)*\1/g, '<span class="syntax-string">$&</span>')
    .replace(/\b(const|let|var|function|return|if|else|for|while|import|export|from|default|class|extends|new|this|async|await|try|catch|throw)\b/g, '<span class="syntax-keyword">$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="syntax-number">$1</span>')
}

export function FileCard({ file }: FileCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const lineCount = file.content.split('\n').length
  const fileIcon = getFileIcon(file.path)

  const copyCode = async () => {
    await navigator.clipboard.writeText(file.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const getBadgeVariant = () => {
    switch (file.action) {
      case 'create':
        return 'success'
      case 'update':
        return 'violet'
      case 'delete':
        return 'error'
      default:
        return 'default'
    }
  }

  return (
    <HudPanel className="overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors text-left"
      >
        {/* File icon */}
        <span className="w-8 h-8 flex items-center justify-center bg-primary/10 text-primary text-xs font-mono font-bold">
          {fileIcon}
        </span>

        {/* File path */}
        <span className="flex-1 font-mono text-sm text-foreground truncate">
          {file.path}
        </span>

        {/* Action badge */}
        <HudBadge variant={getBadgeVariant()}>
          {file.action.toUpperCase()}
        </HudBadge>

        {/* Expand icon */}
        <svg 
          className={cn('w-4 h-4 text-muted-foreground transition-transform', expanded && 'rotate-180')} 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor" 
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Code preview */}
      {expanded && (
        <div className="border-t border-border">
          <div className="max-h-80 overflow-auto bg-background/50">
            <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>
                {file.content.split('\n').map((line, i) => (
                  <div key={i} className="flex">
                    <span className="w-10 text-right pr-4 text-muted-foreground select-none">
                      {i + 1}
                    </span>
                    <span 
                      className="flex-1"
                      dangerouslySetInnerHTML={{ __html: highlightCode(line) || '&nbsp;' }}
                    />
                  </div>
                ))}
              </code>
            </pre>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-3 border-t border-border bg-muted/20">
            <button
              onClick={copyCode}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy Code
                </>
              )}
            </button>

            <span className="text-xs text-muted-foreground">
              {lineCount} lines
            </span>
          </div>
        </div>
      )}
    </HudPanel>
  )
}
