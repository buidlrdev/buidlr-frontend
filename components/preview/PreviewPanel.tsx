'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import JSZip from 'jszip'
import { useAuth } from '@/contexts/AuthContext'
import { useChat, type FileChange } from '@/contexts/ChatContext'
import { HudPanel, HudBadge, StatusDot, ParticleGrid, HexSpinner } from '@/components/ui/hud'
import { PublishModal } from '@/components/explore/PublishModal'
import { cn } from '@/lib/utils'

const PREVIEW_DOMAIN = process.env.NEXT_PUBLIC_PREVIEW_DOMAIN || 'preview.buidlr.dev'

export function PreviewPanel() {
  const { getAccessToken } = useAuth()
  const { currentSession, messages, stopSession, resumeSession, isStreaming } = useChat()
  const [selectedFile, setSelectedFile] = useState<FileChange | null>(null)
  const [activeTab, setActiveTab] = useState<'preview' | 'files'>('files')
  const [previewReady, setPreviewReady] = useState(false)
  const [showPublishModal, setShowPublishModal] = useState(false)
  const [editContent, setEditContent] = useState<string>('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unsaved' | 'error' | null>(null)
  const [codeErrors, setCodeErrors] = useState<{line: number, message: string}[]>([])
  const [filesWidth, setFilesWidth] = useState(30)
  const isDraggingVertical = useRef(false)
  const filesContainerRef = useRef<HTMLDivElement>(null)

  const status = currentSession?.status || 'none'
  const port = currentSession?.containerPort

  // Reset selected file when session changes
  useEffect(() => {
    setSelectedFile(null)
  }, [currentSession?.id])

  // Load file content into editor when selected
  useEffect(() => {
    if (selectedFile) {
      setEditContent(selectedFile.content)
      setSaveStatus(null)
      setCodeErrors(detectBasicErrors(selectedFile.content, selectedFile.path))
    }
  }, [selectedFile])

  // Reset preview state and set timer when container starts running
  useEffect(() => {
    if (status === 'running' && port && currentSession) {
      setPreviewReady(false)
      
      // Give the container time to install deps and start dev server
      const timer = setTimeout(() => {
        setPreviewReady(true)
      }, 8000) // 8 seconds initial wait
      
      return () => clearTimeout(timer)
    } else {
      setPreviewReady(false)
    }
  }, [status, port, currentSession?.id])

  const previewUrl = currentSession && status === 'running' && port
    ? `https://${currentSession.id}.${PREVIEW_DOMAIN}`
    : null

  // Build merged file tree from all messages in current session
  const fileTree = buildFileTree(messages)

  const handleStop = async () => {
    if (currentSession) await stopSession(currentSession.id)
  }

  const handleRestart = async () => {
    if (currentSession) await resumeSession(currentSession.id)
  }

  const handleOpenNewTab = () => {
    if (previewUrl) window.open(previewUrl, '_blank')
  }

  const handleDownloadZip = async () => {
    if (fileTree.length === 0) return
    
    const zip = new JSZip()
    
    for (const file of fileTree) {
      zip.file(file.path, file.content)
    }
    
    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(currentSession?.title || 'buidlr-project').replace(/[^a-zA-Z0-9-_]/g, '_')}.zip`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // Handle vertical drag (files/code resize)
  const handleVerticalMouseDown = (e: React.MouseEvent) => {
    isDraggingVertical.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingVertical.current || !filesContainerRef.current) return
      const parent = filesContainerRef.current.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const newWidth = ((e.clientX - rect.left) / rect.width) * 100
      setFilesWidth(Math.min(80, Math.max(15, newWidth)))
    }

    const handleMouseUp = () => {
      isDraggingVertical.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const handleSaveFile = async (filePath: string, content: string) => {
    if (!currentSession) return

    setIsSaving(true)

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sessions/${currentSession.id}/files`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ path: filePath, content }),
      })
      const data = await res.json()

      if (data.success) {
        setSaveStatus('saved')
        // Update file in local state
        if (selectedFile) {
          setSelectedFile({ ...selectedFile, content, action: 'update' })
        }
        // Auto-clear "Saved" status after 2 seconds
        setTimeout(() => setSaveStatus(null), 2000)
      } else {
        setSaveStatus('error')
      }
    } catch (err) {
      setSaveStatus('error')
    } finally {
      setIsSaving(false)
    }
  }

  if (!currentSession) {
    return (
      <div className="flex-1 flex items-center justify-center relative bg-background">
        <ParticleGrid className="opacity-30" />
        <div className="text-center z-10">
          <Image src="/logo.png" alt="" width={60} height={60} className="mx-auto mb-4 opacity-20" />
          <p className="text-muted-foreground font-display text-sm uppercase tracking-widest">
            No session selected
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Tab switcher */}
      <div className="flex border-b border-border bg-card">
        <button
          onClick={() => setActiveTab('files')}
          className={cn(
            'flex-1 py-2.5 text-xs font-display uppercase tracking-wider transition-colors',
            activeTab === 'files'
              ? 'text-primary border-b-2 border-primary'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Files ({fileTree.length})
        </button>
        <button
          onClick={() => setActiveTab('preview')}
          className={cn(
            'flex-1 py-2.5 text-xs font-display uppercase tracking-wider transition-colors',
            activeTab === 'preview'
              ? 'text-primary border-b-2 border-primary'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Preview
        </button>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'files' ? (
          <div className="flex flex-col h-full">
            {/* Files tab header with download button */}
            <div className="flex items-center justify-between p-3 border-b border-border bg-card">
              <span className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                {fileTree.length} files
              </span>
              {fileTree.length > 0 && (
                <button
                  onClick={handleDownloadZip}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download ZIP
                </button>
              )}
            </div>

            {/* File list and viewer */}
            <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
            {/* File list */}
            <div ref={filesContainerRef} style={{ width: `${filesWidth}%` }} className="flex-shrink-0 border-b md:border-b-0 md:border-r border-border overflow-y-auto bg-card/50">
              {fileTree.length === 0 ? (
                <div className="p-4 text-center">
                  {isStreaming ? (
                    <div className="space-y-3 py-4">
                      <HexSpinner size={40} className="mx-auto" />
                      <p className="text-xs text-primary font-display uppercase tracking-wider animate-pulse">
                        Generating files...
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No files yet</p>
                  )}
                </div>
              ) : (
                <div className="py-2">
                  {fileTree.map((file) => (
                    <FileTreeItem
                      key={file.path}
                      file={file}
                      isSelected={selectedFile?.path === file.path}
                      onClick={() => setSelectedFile(file)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Drag handle - vertical */}
            <div
              onMouseDown={handleVerticalMouseDown}
              className="hidden md:block w-1.5 bg-border hover:bg-primary/50 cursor-col-resize flex-shrink-0 transition-colors relative group"
            >
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-0.5 h-8 bg-primary/50 rounded-full" />
              </div>
            </div>

            {/* File content viewer */}
            <div style={{ width: `calc(${100 - filesWidth}% - 1px)` }} className="flex-1 overflow-auto bg-background">
              {selectedFile ? (
                <div className="h-full flex flex-col">
                  {/* File header with save button */}
                  <div className="flex items-center justify-between p-3 border-b border-border bg-card">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-mono text-foreground truncate">{selectedFile.path}</span>
                      <HudBadge variant={selectedFile.action === 'create' ? 'success' : selectedFile.action === 'update' ? 'violet' : 'error'}>
                        {selectedFile.action.toUpperCase()}
                      </HudBadge>
                      {saveStatus === 'saved' && (
                        <span className="text-[10px] text-primary font-display uppercase tracking-wider animate-pulse">Saved</span>
                      )}
                      {saveStatus === 'unsaved' && (
                        <span className="text-[10px] text-yellow-400 font-display uppercase tracking-wider">● Unsaved</span>
                      )}
                      {saveStatus === 'error' && (
                        <span className="text-[10px] text-destructive font-display uppercase tracking-wider">Save Failed</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Error count */}
                      {codeErrors.length > 0 && (
                        <span className="px-2 py-0.5 text-[10px] font-display uppercase tracking-wider text-destructive border border-destructive/30 bg-destructive/10">
                          {codeErrors.length} {codeErrors.length === 1 ? 'issue' : 'issues'}
                        </span>
                      )}
                      {/* Copy */}
                      <button
                        onClick={() => navigator.clipboard.writeText(editContent)}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1"
                      >
                        Copy
                      </button>
                      {/* Save button */}
                      {saveStatus === 'unsaved' && (
                        <button
                          onClick={() => handleSaveFile(selectedFile.path, editContent)}
                          disabled={isSaving}
                          className="flex items-center gap-1 px-3 py-1 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors disabled:opacity-50"
                        >
                          {isSaving ? 'Saving...' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Code editor area */}
                  <div className="flex-1 overflow-auto relative">
                    <div className="flex min-h-full">
                      {/* Line numbers + error indicators */}
                      <div className="flex-shrink-0 bg-card/30 select-none border-r border-border/50 py-2">
                        {editContent.split('\n').map((_, i) => {
                          const lineError = codeErrors.find(e => e.line === i + 1)
                          return (
                            <div
                              key={i}
                              className={cn(
                                'px-3 text-right text-xs font-mono leading-6 min-w-[3rem]',
                                lineError ? 'text-destructive bg-destructive/10' : 'text-muted-foreground'
                              )}
                              title={lineError?.message || ''}
                            >
                              {lineError && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-destructive mr-1 mb-0.5" />
                              )}
                              {i + 1}
                            </div>
                          )
                        })}
                      </div>

                      {/* Editable textarea */}
                      <textarea
                        value={editContent}
                        onChange={(e) => {
                          setEditContent(e.target.value)
                          setSaveStatus('unsaved')
                          setCodeErrors(detectBasicErrors(e.target.value, selectedFile.path))
                        }}
                        onKeyDown={(e) => {
                          // Cmd/Ctrl + S to save
                          if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                            e.preventDefault()
                            handleSaveFile(selectedFile.path, editContent)
                          }
                          // Tab inserts 2 spaces
                          if (e.key === 'Tab') {
                            e.preventDefault()
                            const start = e.currentTarget.selectionStart
                            const end = e.currentTarget.selectionEnd
                            const newContent = editContent.substring(0, start) + '  ' + editContent.substring(end)
                            setEditContent(newContent)
                            setSaveStatus('unsaved')
                            setTimeout(() => {
                              e.currentTarget.selectionStart = e.currentTarget.selectionEnd = start + 2
                            }, 0)
                          }
                        }}
                        className="flex-1 bg-transparent text-foreground font-mono text-xs leading-6 p-2 resize-none outline-none whitespace-pre overflow-x-auto min-w-0"
                        spellCheck={false}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                      />
                    </div>
                  </div>

                  {/* Problems panel at bottom (VS Code style) */}
                  {codeErrors.length > 0 && (
                    <div className="border-t border-border bg-card max-h-32 overflow-y-auto">
                      <div className="p-2">
                        <p className="text-[10px] font-display uppercase tracking-wider text-destructive mb-1">Problems</p>
                        {codeErrors.map((err, i) => (
                          <div key={i} className="flex items-start gap-2 py-0.5 text-xs">
                            <span className="text-destructive flex-shrink-0 mt-0.5">●</span>
                            <span className="text-muted-foreground font-mono">Ln {err.line}</span>
                            <span className="text-foreground">{err.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Keyboard shortcut hint */}
                  <div className="border-t border-border bg-card/50 px-3 py-1.5 flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {editContent.split('\n').length} lines
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {typeof navigator !== 'undefined' && navigator.platform.includes('Mac') ? '⌘S' : 'Ctrl+S'} to save · Tab to indent
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full min-h-[200px]">
                  <p className="text-sm text-muted-foreground">Select a file to view</p>
                </div>
              )}
            </div>
            </div>
          </div>
        ) : (
          /* Preview tab */
          <div className="h-full">
            {status === 'running' && previewUrl && previewReady ? (
              <div className="h-full relative">
                <iframe
                  key={previewUrl}
                  src={previewUrl}
                  className="w-full h-full border-0"
                  title="App Preview"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                />
                
                {/* Refresh button overlay */}
                <button
                  onClick={() => {
                    setPreviewReady(false)
                    setTimeout(() => setPreviewReady(true), 1000)
                  }}
                  className="absolute top-3 right-3 p-2 bg-card/80 backdrop-blur border border-border hover:border-primary/30 transition-colors z-20"
                  title="Refresh preview"
                >
                  <svg className="w-4 h-4 text-muted-foreground hover:text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>
            ) : status === 'running' && previewUrl && !previewReady ? (
              <div className="h-full flex items-center justify-center bg-background relative">
                <ParticleGrid className="opacity-20" />
                <div className="text-center space-y-4 z-10">
                  <HexSpinner size={60} className="mx-auto" />
                  <div className="space-y-2">
                    <p className="text-sm text-foreground font-display uppercase tracking-wider">
                      Setting up preview...
                    </p>
                    <p className="text-xs text-muted-foreground animate-pulse">
                      Installing dependencies &amp; starting dev server
                    </p>
                    <p className="text-xs text-muted-foreground mt-4">
                      This may take 30-60 seconds
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full relative">
                <ParticleGrid className="opacity-20" />
                <div className="text-center z-10">
                  <Image src="/logo.png" alt="" width={80} height={80} className="mx-auto mb-4 opacity-20" />
                  <p className="text-muted-foreground mb-4">
                    {status === 'stopped'
                      ? 'Container stopped. Restart to see preview.'
                      : 'Start building to see preview'}
                  </p>
                  {status === 'stopped' && (
                    <button
                      onClick={handleRestart}
                      className="px-4 py-2 bg-primary text-primary-foreground font-display text-xs uppercase tracking-wider hover:bg-primary/90 transition-colors"
                      style={{
                        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
                      }}
                    >
                      Restart Container
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Container status HUD */}
      <div className="border-t border-border bg-card p-3">
        <HudPanel className="p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                  Container:
                </span>
                <div className="flex items-center gap-1.5">
                  <StatusDot status={status} />
                  <HudBadge variant={status === 'running' ? 'success' : 'default'}>
                    {status.toUpperCase()}
                  </HudBadge>
                </div>
              </div>
              {port && status === 'running' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-display uppercase tracking-wider text-muted-foreground">Port:</span>
                  <span className="text-xs font-mono text-foreground">{port}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {status === 'running' && (
                <>
                  <button onClick={handleStop} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors">
                    Stop
                  </button>
                  <button onClick={handleOpenNewTab} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors">
                    Open
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </button>
                </>
              )}
              {status === 'stopped' && (
                <button onClick={handleRestart} className="px-3 py-1.5 text-xs font-display uppercase tracking-wider text-primary border border-primary/30 hover:bg-primary/10 transition-colors">
                  Restart
                </button>
              )}
              {/* Publish button - show when session has files */}
              {currentSession && fileTree.length > 0 && (
                <>
                  <button
                    onClick={() => setShowPublishModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-display uppercase tracking-wider text-violet-400 border border-violet-400/30 hover:bg-violet-400/10 transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    Publish
                  </button>
                </>
              )}
            </div>
          </div>
        </HudPanel>
      </div>

      {/* Publish Modal */}
      {showPublishModal && currentSession && (
        <PublishModal
          sessionId={currentSession.id}
          defaultName={currentSession.title || ''}
          onClose={() => setShowPublishModal(false)}
          onPublished={() => {
            setShowPublishModal(false)
          }}
        />
      )}
    </div>
  )
}

// Build merged file tree from all chat messages
function buildFileTree(messages: { files?: FileChange[] }[]): FileChange[] {
  const fileMap = new Map<string, FileChange>()
  
  for (const msg of messages) {
    if (msg.files) {
      for (const file of msg.files) {
        if (file.action === 'delete') {
          fileMap.delete(file.path)
        } else {
          fileMap.set(file.path, file)
        }
      }
    }
  }

  // Sort: folders first (by depth), then alphabetically
  return Array.from(fileMap.values()).sort((a, b) => {
    const aDepth = a.path.split('/').length
    const bDepth = b.path.split('/').length
    if (aDepth !== bDepth) return aDepth - bDepth
    return a.path.localeCompare(b.path)
  })
}

/**
 * Basic code error detection — catches common syntax issues
 * Similar to VS Code's basic diagnostics
 */
function detectBasicErrors(content: string, filePath: string): { line: number; message: string }[] {
  const errors: { line: number; message: string }[] = []
  const lines = content.split('\n')
  const ext = filePath.split('.').pop()?.toLowerCase()

  let braces = 0, parens = 0, brackets = 0

  lines.forEach((line, i) => {
    const lineNum = i + 1
    const trimmed = line.trim()

    // Skip comments
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return

    // Count brackets
    for (const char of line) {
      if (char === '{') braces++
      if (char === '}') braces--
      if (char === '(') parens++
      if (char === ')') parens--
      if (char === '[') brackets++
      if (char === ']') brackets--
    }

    // JS/JSX/TS/TSX checks
    if (['js', 'jsx', 'ts', 'tsx'].includes(ext || '')) {
      if (trimmed.includes('console.log(')) {
        errors.push({ line: lineNum, message: 'console.log statement found' })
      }
      if (trimmed === 'catch {}' || trimmed === 'catch (e) {}' || trimmed === 'catch(e){}') {
        errors.push({ line: lineNum, message: 'Empty catch block' })
      }
      if (trimmed.includes('TODO') || trimmed.includes('FIXME') || trimmed.includes('HACK')) {
        const tag = trimmed.includes('TODO') ? 'TODO' : trimmed.includes('FIXME') ? 'FIXME' : 'HACK'
        errors.push({ line: lineNum, message: `${tag} comment found` })
      }
      if (trimmed.startsWith('import ') && lines.slice(0, i).some(l => l.trim() === trimmed)) {
        errors.push({ line: lineNum, message: 'Duplicate import' })
      }
    }

    // CSS checks
    if (['css', 'scss'].includes(ext || '')) {
      if (line.includes(':') && !line.includes(';') && !trimmed.endsWith('{') && !trimmed.endsWith(',') && !trimmed.startsWith('//') && !trimmed.startsWith('@') && trimmed.length > 0 && !trimmed.endsWith('}')) {
        errors.push({ line: lineNum, message: 'Possible missing semicolon' })
      }
    }
  })

  // Final bracket balance
  if (braces !== 0) {
    errors.push({ line: lines.length, message: `Unmatched braces (${braces > 0 ? braces + ' unclosed' : Math.abs(braces) + ' extra'})` })
  }
  if (parens !== 0) {
    errors.push({ line: lines.length, message: `Unmatched parentheses (${parens > 0 ? parens + ' unclosed' : Math.abs(parens) + ' extra'})` })
  }
  if (brackets !== 0) {
    errors.push({ line: lines.length, message: `Unmatched brackets (${brackets > 0 ? brackets + ' unclosed' : Math.abs(brackets) + ' extra'})` })
  }

  return errors
}

// File tree item component
function FileTreeItem({ file, isSelected, onClick }: { file: FileChange; isSelected: boolean; onClick: () => void }) {
  const fileName = file.path.split('/').pop() || file.path
  const ext = fileName.split('.').pop()?.toLowerCase()

  // File icon color by extension
  const iconColor = (() => {
    switch (ext) {
      case 'js': case 'jsx': return 'text-yellow-400'
      case 'ts': case 'tsx': return 'text-blue-400'
      case 'css': case 'scss': return 'text-pink-400'
      case 'html': return 'text-orange-400'
      case 'json': return 'text-green-400'
      case 'md': return 'text-gray-400'
      default: return 'text-muted-foreground'
    }
  })()

  const indent = (file.path.split('/').length - 1) * 12

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-1.5 text-xs font-mono flex items-center gap-2 hover:bg-muted/30 transition-colors',
        isSelected && 'bg-primary/10 text-primary'
      )}
      style={{ paddingLeft: `${12 + indent}px` }}
    >
      <span className={cn('text-[10px] font-bold w-6', iconColor)}>
        {ext?.toUpperCase().slice(0, 3) || '···'}
      </span>
      <span className="truncate flex-1">{fileName}</span>
    </button>
  )
}
