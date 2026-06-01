'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { useWallets } from '@privy-io/react-auth'
import { useAuth } from '@/contexts/AuthContext'
import { useCredits } from '@/contexts/CreditsContext'
import { fetchCredits, fetchChainInfo, type CreditTransaction } from '@/lib/api'
import { HudPanel, HudBadge, HexSpinner, CircuitLine } from '@/components/ui/hud'
import { cn } from '@/lib/utils'

const CREDIT_RATE_PER_ETH = 100000 // 0.01 ETH = 1000 credits

export function CreditsTab() {
  const { getAccessToken } = useAuth()
  const { balance, updateBalance } = useCredits()
  const { wallets, ready: walletsReady } = useWallets()
  const activeWallet = wallets.length > 0 ? wallets[0] : null
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [chainInfo, setChainInfo] = useState<{ chainId: number; name: string; buidlrWallet: string; chainName?: string; blockExplorer?: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [ethAmount, setEthAmount] = useState('0.01')
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [purchaseStatus, setPurchaseStatus] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setIsLoading(true)
    try {
      const [creditsRes, chainRes] = await Promise.all([
        fetchCredits(getAccessToken),
        fetchChainInfo(),
      ])
      
      if (creditsRes.success && creditsRes.data) {
        updateBalance(creditsRes.data.balance)
        setTransactions(creditsRes.data.transactions)
      }
      if (chainRes.success && chainRes.data) {
        setChainInfo(chainRes.data)
      }
    } catch (err) {
      setError('Failed to load credits data')
    } finally {
      setIsLoading(false)
    }
  }

  const creditsPreview = parseFloat(ethAmount || '0') * CREDIT_RATE_PER_ETH

  async function fetchTransactions() {
    const creditsRes = await fetchCredits(getAccessToken)
    if (creditsRes.success && creditsRes.data) {
      updateBalance(creditsRes.data.balance)
      setTransactions(creditsRes.data.transactions)
    }
  }

  const handlePurchase = async () => {
    const ethVal = parseFloat(ethAmount || '0')
    if (!ethVal || ethVal <= 0) return
    if (!chainInfo?.buidlrWallet) {
      setError('Chain config not loaded')
      return
    }
    if (!activeWallet) {
      setError('No wallet connected. Please connect a wallet first.')
      return
    }

    setIsPurchasing(true)
    setError(null)
    setSuccessMessage(null)
    setPurchaseStatus('Preparing transaction...')

    // Helper to wait for transaction confirmation
    const waitForReceipt = async (hash: string, maxAttempts = 30): Promise<boolean> => {
      const provider = await activeWallet.getEthereumProvider()
      
      for (let i = 0; i < maxAttempts; i++) {
        try {
          const receipt = await provider.request({
            method: 'eth_getTransactionReceipt',
            params: [hash],
          }) as { status?: string } | null
          
          if (receipt && receipt.status) {
            if (receipt.status === '0x1') {
              return true // success
            } else {
              throw new Error('Transaction failed on-chain')
            }
          }
        } catch (err: unknown) {
          const error = err as { message?: string }
          if (error.message === 'Transaction failed on-chain') throw err
        }
        
        // Wait 2 seconds before next check
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
      
      throw new Error('Transaction confirmation timeout. Please check your wallet and try again.')
    }

    try {
      // Get the wallet provider
      const provider = await activeWallet.getEthereumProvider()

      // Switch to the correct chain if needed
      setPurchaseStatus('Switching network...')
      try {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x' + chainInfo.chainId.toString(16) }],
        })
      } catch (switchError: unknown) {
        // Chain not added — try adding it
        const err = switchError as { code?: number }
        if (err.code === 4902) {
          await provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0x' + chainInfo.chainId.toString(16),
              chainName: chainInfo.chainName || chainInfo.name,
              rpcUrls: [process.env.NEXT_PUBLIC_API_URL + '/api/rpc/proxy'],
              nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
              blockExplorerUrls: chainInfo.blockExplorer ? [chainInfo.blockExplorer] : undefined,
            }],
          })
        }
      }

      // Convert ETH to wei (hex)
      const weiValue = BigInt(Math.floor(ethVal * 1e18))
      const hexValue = '0x' + weiValue.toString(16)

      // Send transaction via the wallet provider
      setPurchaseStatus('Sending transaction...')
      const txHash = await provider.request({
        method: 'eth_sendTransaction',
        params: [{
          from: activeWallet.address,
          to: chainInfo.buidlrWallet,
          value: hexValue,
        }],
      }) as string

      // Wait for transaction to be confirmed on-chain
      setPurchaseStatus('Waiting for confirmation...')
      await waitForReceipt(txHash)

      // Verify on backend and add credits
      setPurchaseStatus('Verifying purchase...')
      const token = await getAccessToken()
      const purchaseRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/credits/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ txHash }),
      })

      const purchaseData = await purchaseRes.json()

      if (purchaseData.success && purchaseData.data) {
        // Update balance in context
        updateBalance(purchaseData.data.newBalance ?? purchaseData.data.balance)
        // Show success
        setSuccessMessage(`Added ${purchaseData.data.creditsAdded.toLocaleString()} credits!`)
        setEthAmount('0.01')
        // Refresh transaction history
        fetchTransactions()
      } else {
        throw new Error(purchaseData.error || 'Purchase verification failed')
      }
    } catch (err: unknown) {
      const error = err as { code?: number; message?: string }
      if (error.code === 4001 || error.message?.includes('rejected')) {
        setError('Transaction cancelled')
      } else {
        setError(error.message || 'Transaction failed')
      }
    } finally {
      setIsPurchasing(false)
      setPurchaseStatus(null)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const truncateTxHash = (hash: string) => {
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <HexSpinner size={40} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <HudPanel className="p-4 border-destructive/50">
          <p className="text-sm text-destructive">{error}</p>
        </HudPanel>
      )}

      {successMessage && (
        <HudPanel className="p-4 border-primary/50">
          <p className="text-sm text-primary">{successMessage}</p>
        </HudPanel>
      )}

      {/* Balance display */}
      <HudPanel variant="glow" className="p-8 text-center">
        <p className="text-xs font-display uppercase tracking-[0.2em] text-muted-foreground mb-2">
          Current Balance
        </p>
        <div className="flex items-center justify-center gap-3">
          <svg className="w-8 h-8 text-primary" fill="currentColor" viewBox="0 0 24 24">
            <path d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <span className="font-display text-5xl text-primary">
            {balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-2">credits</p>
      </HudPanel>

      {/* Purchase section */}
      <HudPanel className="p-6">
        <h3 className="font-display text-sm uppercase tracking-widest text-foreground mb-4">
          Buy Credits
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
              ETH Amount
            </label>
            <input
              type="number"
              value={ethAmount}
              onChange={(e) => setEthAmount(e.target.value)}
              step="0.001"
              min="0.001"
              className="w-full bg-muted/50 border border-border px-4 py-3 text-lg font-mono text-foreground focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-display uppercase tracking-wider text-muted-foreground mb-2">
              Credits You{"'"}ll Receive
            </label>
            <div className="bg-muted/30 border border-border px-4 py-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span className="text-lg font-display text-primary">
                {creditsPreview.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {chainInfo && (
          <p className="text-xs text-muted-foreground mt-3">
            Network: {chainInfo.name}
          </p>
        )}

        {walletsReady && activeWallet && (
          <div className="text-xs text-muted-foreground mt-2">
            Wallet: {activeWallet.address.slice(0, 6)}...{activeWallet.address.slice(-4)} ({activeWallet.walletClientType})
          </div>
        )}

        {walletsReady && !activeWallet && (
          <div className="mt-3 p-3 bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            No wallet connected. Please connect a wallet to purchase credits.
          </div>
        )}

        <button
          onClick={handlePurchase}
          disabled={isPurchasing || !ethAmount || parseFloat(ethAmount) <= 0 || !chainInfo || !activeWallet}
          className={cn(
            'mt-4 w-full flex items-center justify-center gap-2 px-6 py-3',
            'bg-primary text-primary-foreground',
            'font-display text-sm uppercase tracking-wider',
            'hover:bg-primary/90 disabled:opacity-50 transition-colors'
          )}
          style={{
            clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))'
          }}
        >
          {isPurchasing ? (
            <>
              <HexSpinner size={16} />
              {purchaseStatus || 'Processing...'}
            </>
          ) : (
            'Purchase Credits'
          )}
        </button>
      </HudPanel>

      {/* Transaction history */}
      <div>
        <div className="flex items-center gap-4 mb-4">
          <CircuitLine className="flex-1" />
          <h3 className="font-display text-sm uppercase tracking-[0.15em] text-muted-foreground">
            Transaction History
          </h3>
          <CircuitLine className="flex-1" />
        </div>

        {transactions.length === 0 ? (
          <HudPanel className="p-8 text-center">
            <Image src="/logo.png" alt="" width={48} height={48} className="mx-auto mb-3 opacity-20" />
            <p className="text-muted-foreground">No transactions yet</p>
          </HudPanel>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <HudPanel key={tx.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <HudBadge variant={tx.type === 'purchase' ? 'success' : 'default'}>
                      {tx.type.toUpperCase()}
                    </HudBadge>
                    <span className={cn(
                      'font-display text-lg',
                      tx.type === 'purchase' ? 'text-primary' : 'text-muted-foreground'
                    )}>
                      {tx.type === 'purchase' ? '+' : '-'}{Math.abs(tx.amount).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    {tx.txHash && (
                      <a
                        href={`https://sepolia.etherscan.io/tx/${tx.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-primary hover:underline"
                      >
                        {truncateTxHash(tx.txHash)}
                      </a>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatDate(tx.createdAt)}
                    </p>
                  </div>
                </div>
              </HudPanel>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
