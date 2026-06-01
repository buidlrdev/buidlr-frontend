'use client'

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import { useAuth } from './AuthContext'

interface CreditsContextType {
  balance: number
  isLoading: boolean
  updateBalance: (newBalance: number) => void
  deductCredits: (amount: number) => void
  fetchBalance: () => Promise<void>
}

const CreditsContext = createContext<CreditsContextType | undefined>(undefined)

export function CreditsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, getAccessToken } = useAuth()
  const [balance, setBalance] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)

  const fetchBalance = useCallback(async () => {
    if (!isAuthenticated) return
    
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return
    }
    
    setIsLoading(true)
    try {
      const token = await getAccessToken()
      if (!token) return
      
      const res = await fetch(`${apiUrl}/api/credits`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      
      if (!res.ok) {
        console.error(`Failed to fetch credits: ${res.status}`)
        return
      }
      
      const data = await res.json()
      if (data.success && data.data) {
        const newBalance = typeof data.data.balance === 'number' 
          ? data.data.balance 
          : parseFloat(data.data.balance) || 0
        setBalance(newBalance)
      }
    } catch (error) {
      console.error('Failed to fetch credits:', error)
    } finally {
      setIsLoading(false)
      setHasFetched(true)
    }
  }, [isAuthenticated, getAccessToken])

  // Auto-fetch balance when user becomes authenticated
  useEffect(() => {
    if (isAuthenticated && !hasFetched) {
      fetchBalance()
    }
    // Reset hasFetched when user logs out
    if (!isAuthenticated) {
      setHasFetched(false)
      setBalance(0)
    }
  }, [isAuthenticated, hasFetched, fetchBalance])

  const updateBalance = useCallback((newBalance: number) => {
    setBalance(newBalance)
  }, [])

  const deductCredits = useCallback((amount: number) => {
    setBalance(prev => Math.max(0, prev - amount))
  }, [])

  return (
    <CreditsContext.Provider
      value={{
        balance,
        isLoading,
        updateBalance,
        deductCredits,
        fetchBalance,
      }}
    >
      {children}
    </CreditsContext.Provider>
  )
}

export function useCredits() {
  const context = useContext(CreditsContext)
  if (context === undefined) {
    throw new Error('useCredits must be used within a CreditsProvider')
  }
  return context
}
