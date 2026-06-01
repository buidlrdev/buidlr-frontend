'use client'

import { useState, useEffect, useRef } from 'react'
import { HexSpinner } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

interface BuildingAnimationProps {
  className?: string
  isActive?: boolean
}

const statusLines = [
  'ANALYZING REQUEST...',
  'DESIGNING ARCHITECTURE...',
  'GENERATING COMPONENTS...',
  'COMPILING MODULES...',
  'ASSEMBLING PROJECT...',
]

export function BuildingAnimation({ className, isActive = true }: BuildingAnimationProps) {
  const [currentLine, setCurrentLine] = useState(0)
  const [displayedText, setDisplayedText] = useState('')
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!isActive) {
      setCurrentLine(0)
      setDisplayedText('')
      return
    }

    let charIndex = 0
    const text = statusLines[currentLine]

    intervalRef.current = setInterval(() => {
      if (charIndex < text.length) {
        setDisplayedText(text.slice(0, charIndex + 1))
        charIndex++
      } else {
        // Move to next line after a pause
        setTimeout(() => {
          setCurrentLine((prev) => (prev + 1) % statusLines.length)
          setDisplayedText('')
        }, 500)
        if (intervalRef.current) {
          clearInterval(intervalRef.current)
        }
      }
    }, 50)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, currentLine])

  if (!isActive) return null

  return (
    <div className={cn('flex flex-col items-center gap-4 py-8', className)}>
      <HexSpinner size={80} />
      <div className="font-display text-sm uppercase tracking-[0.2em] text-primary">
        <span className="opacity-50">{'> '}</span>
        <span>{displayedText}</span>
        <span className="animate-pulse">_</span>
      </div>
    </div>
  )
}
