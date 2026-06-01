'use client'

import { PrivyProvider } from '@privy-io/react-auth'
import { AuthProvider } from '@/contexts/AuthContext'
import { ChatProvider } from '@/contexts/ChatContext'
import { CreditsProvider } from '@/contexts/CreditsContext'

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID

function CoreProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CreditsProvider>
        <ChatProvider>
          {children}
        </ChatProvider>
      </CreditsProvider>
    </AuthProvider>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Only wrap with PrivyProvider if a valid app ID is configured
  if (!PRIVY_APP_ID) {
    return <CoreProviders>{children}</CoreProviders>
  }

  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#00D4AA',
          logo: undefined,
        },
        loginMethods: ['wallet', 'email', 'google', 'github'],
        embeddedWallets: {
          createOnLogin: 'all-users',
        },
      }}
    >
      <CoreProviders>{children}</CoreProviders>
    </PrivyProvider>
  )
}
