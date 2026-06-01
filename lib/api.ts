const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { body?: unknown } = {},
  getAccessToken?: () => Promise<string | null>
): Promise<ApiResponse<T>> {
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    if (getAccessToken) {
      const token = await getAccessToken()
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
    }

    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })

    return res.json()
  } catch (error) {
    console.error('API fetch error:', error)
    return { success: false, error: 'Network error' }
  }
}

// Explore API
export interface ExploreApp {
  id: string
  name: string
  description?: string
  previewUrl?: string
  techTags: string[]
  cloneCount: number
  createdAt: string
  creator: {
    id: string
    email?: string
    wallet?: string
  }
}

export interface ExploreListResponse {
  apps: ExploreApp[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ExploreDetailResponse extends ExploreApp {
  files: {
    path: string
    action: string
    content: string
  }[]
  customDomain?: string | null
  custom_domain?: string | null
}

export async function fetchExploreApps(params?: {
  page?: number
  limit?: number
  search?: string
  sort?: string
}): Promise<ApiResponse<ExploreListResponse>> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.search) searchParams.set('search', params.search)
  if (params?.sort) searchParams.set('sort', params.sort)

  const query = searchParams.toString()
  return apiFetch<ExploreListResponse>(`/api/explore${query ? `?${query}` : ''}`)
}

export async function fetchExploreAppDetail(id: string): Promise<ApiResponse<ExploreDetailResponse>> {
  return apiFetch<ExploreDetailResponse>(`/api/explore/${id}`)
}

export async function cloneApp(
  id: string,
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<{ sessionId: string; clonedFiles: number; appName: string }>> {
  return apiFetch(`/api/publish/${id}/clone`, { method: 'POST' }, getAccessToken)
}

export async function publishApp(
  sessionId: string,
  data: { name: string; description?: string; techTags?: string[] },
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<{ id: string }>> {
  return apiFetch(
    '/api/publish',
    { method: 'POST', body: { sessionId, ...data } },
    getAccessToken
  )
}

export async function unpublishApp(
  id: string,
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<void>> {
  return apiFetch(`/api/publish/${id}`, { method: 'DELETE' }, getAccessToken)
}

// Providers API
export interface Provider {
  id: string
  displayName: string
  name?: string // fallback for UI
  defaultModel: string
  models: string[]
}

export async function fetchProviders(): Promise<ApiResponse<Provider[]>> {
  return apiFetch<Provider[]>('/api/providers')
}

// API Keys
export interface ApiKey {
  id: string
  provider: string
  label?: string
  maskedKey: string
  isDefault: boolean
  createdAt: string
}

export async function fetchApiKeys(
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<ApiKey[]>> {
  return apiFetch<ApiKey[]>('/api/keys', {}, getAccessToken)
}

export async function addApiKey(
  data: { provider: string; apiKey: string; label?: string },
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<{ id: string }>> {
  return apiFetch('/api/keys', { method: 'POST', body: data }, getAccessToken)
}

export async function deleteApiKey(
  id: string,
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<void>> {
  return apiFetch(`/api/keys/${id}`, { method: 'DELETE' }, getAccessToken)
}

export async function setDefaultKey(
  id: string,
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<void>> {
  return apiFetch(`/api/keys/${id}/default`, { method: 'POST' }, getAccessToken)
}

// Credits
export interface CreditTransaction {
  id: string
  type: 'purchase' | 'consume'
  amount: number
  txHash?: string
  createdAt: string
}

export async function fetchCredits(
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<{ balance: number; transactions: CreditTransaction[] }>> {
  return apiFetch('/api/credits', {}, getAccessToken)
}

export async function purchaseCredits(
  txHash: string,
  getAccessToken: () => Promise<string | null>
): Promise<ApiResponse<{ balance: number; creditsAdded: number }>> {
  return apiFetch('/api/credits/purchase', { method: 'POST', body: { txHash } }, getAccessToken)
}

export async function fetchChainInfo(): Promise<ApiResponse<{ chainId: number; name: string; buidlrWallet: string }>> {
  return apiFetch('/api/rpc/chain')
}
