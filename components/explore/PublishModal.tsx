'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useAuth } from '@/contexts/AuthContext'
import { HudPanel } from '@/components/ui/hud'

interface PublishModalProps {
  sessionId: string
  defaultName: string
  onClose: () => void
  onPublished: () => void
}

const TECH_OPTIONS = ['React', 'Next.js', 'Vite', 'Tailwind', 'TypeScript', 'JavaScript', 'HTML/CSS', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'Firebase', 'Web3', 'Three.js']

export function PublishModal({ sessionId, defaultName, onClose, onPublished }: PublishModalProps) {
  const { getAccessToken } = useAuth()
  const [name, setName] = useState(defaultName)
  const [description, setDescription] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [isPublishing, setIsPublishing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag)
        ? prev.filter(t => t !== tag)
        : prev.length < 5 ? [...prev, tag] : prev
    )
  }

  const handlePublish = async () => {
    if (!name.trim()) {
      setError('App name is required')
      return
    }

    setIsPublishing(true)
    setError(null)

    try {
      const token = await getAccessToken()
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionId,
          name: name.trim(),
          description: description.trim() || null,
          techTags: selectedTags.length > 0 ? selectedTags : null,
        }),
      })

      const data = await res.json()

      if (data.success) {
        onPublished()
      } else {
        setError(data.error || 'Failed to publish')
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to publish'
      setError(message)
    } finally {
      setIsPublishing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <HudPanel className="w-full max-w-lg mx-4 bg-card border border-border p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="" width={24} height={24} />
            <h2 className="font-display text-lg uppercase tracking-wider">Publish to Explore</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            App Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="My Awesome App"
            className="w-full bg-background border border-border px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none transition-colors"
            maxLength={150}
          />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Brief description of what this app does..."
            rows={3}
            className="w-full bg-background border border-border px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none transition-colors resize-none"
            maxLength={500}
          />
        </div>

        <div>
          <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
            Tech Stack (max 5)
          </label>
          <div className="flex flex-wrap gap-2">
            {TECH_OPTIONS.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1 text-xs font-display uppercase tracking-wider border transition-colors ${
                  selectedTags.includes(tag)
                    ? 'bg-primary/20 border-primary text-primary'
                    : 'border-border text-muted-foreground hover:border-primary/30'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handlePublish}
          disabled={isPublishing || !name.trim()}
          className="w-full py-3 bg-primary text-primary-foreground font-display text-sm uppercase tracking-widest hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))'
          }}
        >
          {isPublishing ? 'Publishing...' : 'Publish'}
        </button>
        </HudPanel>
      </div>
    </div>
  )
}
