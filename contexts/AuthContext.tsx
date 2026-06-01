'use client'

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { usePrivy } from '@privy-io/react-auth'

interface User {
  id: string
  email?: string
  wallet?: string
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: () => void
  logout: () => void
  getAccessToken: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { ready, authenticated, user: privyUser, login, logout, getAccessToken } = usePrivy()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    if (ready && authenticated && privyUser) {
      setUser({
        id: privyUser.id,
        email: privyUser.email?.address,
        wallet: privyUser.wallet?.address,
      })
    } else {
      setUser(null)
    }
  }, [ready, authenticated, privyUser])

  const handleGetAccessToken = useCallback(async (): Promise<string | null> => {
    try {
      const token = await getAccessToken()
      return token
    } catch {
      return null
    }
  }, [getAccessToken])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: authenticated,
        isLoading: !ready,
        login,
        logout,
        getAccessToken: handleGetAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
