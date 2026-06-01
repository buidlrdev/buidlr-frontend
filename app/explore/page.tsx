'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { AppCard } from '@/components/explore/AppCard'
import { AppDetailModal } from '@/components/explore/AppDetailModal'
import { HudPanel, CircuitLine, HexSpinner } from '@/components/ui/hud'
import { fetchExploreApps, type ExploreApp } from '@/lib/api'
import { cn } from '@/lib/utils'

function ExploreContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [apps, setApps] = useState<ExploreApp[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)

  // Check for app query param on mount
  useEffect(() => {
    const appId = searchParams.get('app')
    if (appId) {
      setSelectedAppId(appId)
    }
  }, [searchParams])

  // Fetch apps
  useEffect(() => {
    async function loadApps() {
      setIsLoading(true)
      try {
        const res = await fetchExploreApps({
          page,
          limit: 12,
          search: search || undefined,
          sort,
        })
        if (res.success && res.data) {
          setApps(res.data.apps)
          setTotalPages(res.data.pagination.totalPages)
        }
      } catch (error) {
        console.error('Failed to load apps:', error)
      } finally {
        setIsLoading(false)
      }
    }
    loadApps()
  }, [page, search, sort])

  const handleAppClick = (app: ExploreApp) => {
    setSelectedAppId(app.id)
    router.push(`/explore?app=${app.id}`, { scroll: false })
  }

  const handleCloseModal = () => {
    setSelectedAppId(null)
    router.push('/explore', { scroll: false })
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-1 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <CircuitLine className="flex-1" />
            <h1 className="font-display text-xl md:text-2xl uppercase tracking-[0.15em] text-foreground">
              Explore Builds
            </h1>
            <CircuitLine className="flex-1" />
          </div>

          {/* Filters */}
          <HudPanel className="p-4 mb-8">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search apps..."
                  className="w-full bg-muted/50 border border-border px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                />
              </div>

              {/* Sort */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-display uppercase tracking-wider text-muted-foreground">
                  Sort:
                </label>
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value)
                    setPage(1)
                  }}
                  className="bg-muted/50 border border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="recent">Most Recent</option>
                  <option value="popular">Most Cloned</option>
                  <option value="name">Name</option>
                </select>
              </div>
            </form>
          </HudPanel>

          {/* Apps grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <HexSpinner size={60} />
            </div>
          ) : apps.length === 0 ? (
            <div className="text-center py-20">
              <Image src="/logo.png" alt="" width={80} height={80} className="mx-auto mb-4 opacity-20" />
              <p className="text-muted-foreground mb-2">No apps found</p>
              <p className="text-sm text-muted-foreground/60">
                {search ? 'Try a different search term' : 'Be the first to publish something!'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {apps.map((app) => (
                  <AppCard 
                    key={app.id} 
                    app={app} 
                    onClick={() => handleAppClick(app)}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 text-sm font-display uppercase tracking-wider text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Prev
                  </button>
                  <span className="px-4 py-2 text-sm font-mono text-foreground">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 text-sm font-display uppercase tracking-wider text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />

      {/* App detail modal */}
      {selectedAppId && (
        <AppDetailModal 
          appId={selectedAppId} 
          onClose={handleCloseModal}
        />
      )}
    </div>
  )
}

export default function ExplorePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center">
          <HexSpinner size={60} />
        </main>
        <Footer />
      </div>
    }>
      <ExploreContent />
    </Suspense>
  )
}
