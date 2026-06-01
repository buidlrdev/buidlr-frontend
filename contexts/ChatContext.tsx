'use client'

import { createContext, useContext, useReducer, useCallback, useRef, useEffect, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { useCredits } from './CreditsContext'

// Types
export interface FileChange {
  path: string
  action: 'create' | 'update' | 'delete'
  content: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  files?: FileChange[]
  credits?: number
  tokens?: number
  model?: string
  timestamp: Date
}

export interface Session {
  id: string
  title: string
  sessionType?: 'app' | 'agent'
  status: 'running' | 'stopped' | 'none'
  containerPort?: number
  lastActivity: Date
}

interface ChatState {
  currentSession: Session | null
  sessions: Session[]
  messages: Message[]
  isStreaming: boolean
  isConnected: boolean
  streamingContent: string
  streamingFiles: FileChange[]
}

type ChatAction =
  | { type: 'SET_SESSIONS'; sessions: Session[] }
  | { type: 'SET_CURRENT_SESSION'; session: Session | null }
  | { type: 'ADD_SESSION'; session: Session }
  | { type: 'UPDATE_SESSION'; sessionId: string; updates: Partial<Session> }
  | { type: 'SET_MESSAGES'; messages: Message[] }
  | { type: 'ADD_MESSAGE'; message: Message }
  | { type: 'UPDATE_MESSAGE'; messageId: string; updates: Partial<Message> }
  | { type: 'SET_STREAMING'; isStreaming: boolean }
  | { type: 'SET_CONNECTED'; isConnected: boolean }
  | { type: 'APPEND_STREAMING_CONTENT'; content: string }
  | { type: 'ADD_STREAMING_FILE'; file: FileChange }
  | { type: 'CLEAR_STREAMING' }
  | { type: 'FINALIZE_STREAMING_MESSAGE'; credits?: number; tokens?: number; model?: string }

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_SESSIONS':
      return { ...state, sessions: action.sessions }
    case 'SET_CURRENT_SESSION':
      // Only clear messages if switching to a DIFFERENT session
      if (state.currentSession?.id === action.session?.id) {
        return { ...state, currentSession: action.session }
      }
      return { ...state, currentSession: action.session, messages: [] }
    case 'ADD_SESSION':
      return { ...state, sessions: [action.session, ...state.sessions] }
    case 'UPDATE_SESSION':
      return {
        ...state,
        sessions: state.sessions.map(s =>
          s.id === action.sessionId ? { ...s, ...action.updates } : s
        ),
        currentSession:
          state.currentSession?.id === action.sessionId
            ? { ...state.currentSession, ...action.updates }
            : state.currentSession,
      }
    case 'SET_MESSAGES':
      return { ...state, messages: action.messages }
    case 'ADD_MESSAGE':
      return { ...state, messages: [...state.messages, action.message] }
    case 'UPDATE_MESSAGE':
      return {
        ...state,
        messages: state.messages.map(m =>
          m.id === action.messageId ? { ...m, ...action.updates } : m
        ),
      }
    case 'SET_STREAMING':
      return { ...state, isStreaming: action.isStreaming }
    case 'SET_CONNECTED':
      return { ...state, isConnected: action.isConnected }
    case 'APPEND_STREAMING_CONTENT':
      return { ...state, streamingContent: state.streamingContent + action.content }
    case 'ADD_STREAMING_FILE':
      return { ...state, streamingFiles: [...state.streamingFiles, action.file] }
    case 'CLEAR_STREAMING':
      return { ...state, streamingContent: '', streamingFiles: [], isStreaming: false }
    case 'FINALIZE_STREAMING_MESSAGE': {
      const newMessage: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: state.streamingContent,
        files: state.streamingFiles.length > 0 ? state.streamingFiles : undefined,
        credits: action.credits,
        tokens: action.tokens,
        model: action.model,
        timestamp: new Date(),
      }
      return {
        ...state,
        messages: [...state.messages, newMessage],
        streamingContent: '',
        streamingFiles: [],
        isStreaming: false,
      }
    }
    default:
      return state
  }
}

const initialState: ChatState = {
  currentSession: null,
  sessions: [],
  messages: [],
  isStreaming: false,
  isConnected: false,
  streamingContent: '',
  streamingFiles: [],
}

interface ChatContextType extends ChatState {
  connect: () => Promise<void>
  disconnect: () => void
  joinSession: (sessionId: string) => void
  leaveSession: () => void
  sendMessage: (message: string, provider: string, model: string, useOwnKey: boolean) => void
  createSession: (type?: 'app' | 'agent', name?: string) => Promise<string | null>
  fetchSessions: (type?: 'app' | 'agent') => Promise<void>
  resumeSession: (sessionId: string) => Promise<void>
  stopSession: (sessionId: string) => Promise<void>
  clearState: () => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, getAccessToken } = useAuth()
  const { updateBalance } = useCredits()
  const [state, dispatch] = useReducer(chatReducer, initialState)
  const wsRef = useRef<WebSocket | null>(null)
  const hasConnected = useRef(false)
  const currentSessionRef = useRef<string | null>(null)

  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const token = await getAccessToken()
    if (!token) return

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001'
    const ws = new WebSocket(`${wsUrl}?token=${token}`)

    ws.onopen = () => {
      dispatch({ type: 'SET_CONNECTED', isConnected: true })
      
      // Rejoin current session if we had one before disconnect
      const currentId = currentSessionRef.current
      if (currentId) {
        ws.send(JSON.stringify({
          type: 'join_session',
          sessionId: currentId,
        }))
        fetchSessionMessages(currentId)
      }
    }

    ws.onclose = () => {
      dispatch({ type: 'SET_CONNECTED', isConnected: false })
      
      // Auto-reconnect after 3 seconds if still authenticated
      if (isAuthenticated) {
        setTimeout(() => {
          if (!wsRef.current || wsRef.current.readyState === WebSocket.CLOSED) {
            connect()
          }
        }, 3000)
      }
    }

    ws.onerror = () => {
      dispatch({ type: 'SET_CONNECTED', isConnected: false })
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        switch (msg.type) {
          case 'connected':
            break
          case 'joined_session':
            break
          case 'chat_start':
            dispatch({ type: 'SET_STREAMING', isStreaming: true })
            break
          case 'chat_text':
            dispatch({ type: 'APPEND_STREAMING_CONTENT', content: msg.content || '' })
            break
          case 'chat_file':
            if (msg.file) {
              dispatch({
                type: 'ADD_STREAMING_FILE',
                file: {
                  path: msg.file.path,
                  action: msg.file.action,
                  content: msg.file.content,
                },
              })
            }
            break
          case 'chat_done':
            dispatch({
              type: 'FINALIZE_STREAMING_MESSAGE',
              credits: msg.creditsConsumed,
            })
            // Refresh credits balance after each chat
            refreshCredits()
            break
          case 'chat_error':
            dispatch({ type: 'CLEAR_STREAMING' })
            break
          case 'credit_low':
            dispatch({ type: 'CLEAR_STREAMING' })
            break
          case 'container_status':
            if (msg.sessionId) {
              dispatch({
                type: 'UPDATE_SESSION',
                sessionId: msg.sessionId,
                updates: { status: msg.status, containerPort: msg.port },
              })
            }
            break
          case 'left_session':
            break
        }
      } catch {
        console.error('Failed to parse WS message')
      }
    }

    wsRef.current = ws
  }, [getAccessToken, updateBalance])

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    dispatch({ type: 'SET_CONNECTED', isConnected: false })
  }, [])

  const refreshCredits = useCallback(async () => {
    const token = await getAccessToken()
    if (!token) return

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/credits`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.success && data.data) {
        const balance = data.data.balance !== undefined ? parseFloat(data.data.balance) : null
        if (balance !== null) {
          updateBalance(balance)
        }
      }
    } catch (err) {
      console.error('Failed to refresh credits:', err)
    }
  }, [getAccessToken, updateBalance])

  const fetchSessionMessages = useCallback(async (sessionId: string) => {
    const token = await getAccessToken()
    if (!token) return

    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return
    }

    try {
      const res = await fetch(`${apiUrl}/api/sessions/${sessionId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })

      // Handle 404 gracefully — new session with no messages yet
      if (!res.ok) {
        console.warn(`Session ${sessionId} returned ${res.status} — setting empty messages`)
        dispatch({ type: 'SET_MESSAGES', messages: [] })
        return
      }

      const data = await res.json()
      if (data.success && data.data) {
        const session = data.data
        const msgs = (session.messages || []).map((m: { id: string; role: string; content: string; file_changes?: string | object; fileChanges?: string | object; credits_consumed?: string; creditsConsumed?: string; model?: string; created_at?: string; createdAt?: string }) => {
          // Handle file_changes being either a JSON string or already-parsed object
          const rawFileChanges = m.file_changes || m.fileChanges
          let parsedFiles: FileChange[] | undefined
          if (rawFileChanges) {
            if (typeof rawFileChanges === 'string') {
              try {
                parsedFiles = JSON.parse(rawFileChanges)
              } catch {
                parsedFiles = undefined
              }
            } else {
              parsedFiles = rawFileChanges as FileChange[]
            }
          }

          const credits = m.credits_consumed || m.creditsConsumed
          return {
            id: m.id,
            role: m.role,
            content: m.content,
            files: parsedFiles,
            credits: credits ? parseFloat(credits) : undefined,
            model: m.model,
            timestamp: new Date(m.created_at || m.createdAt || Date.now()),
          }
        })
        dispatch({ type: 'SET_MESSAGES', messages: msgs })
      } else {
        // Success but no data — set empty
        dispatch({ type: 'SET_MESSAGES', messages: [] })
      }
    } catch (error) {
      console.error('Failed to fetch session messages:', error)
      // Don't block — set empty messages so UI still works
      dispatch({ type: 'SET_MESSAGES', messages: [] })
    }
  }, [getAccessToken])

  const joinSession = useCallback(async (sessionId: string) => {
    // Try to find session in list, but if not found, create a minimal session object
    // This handles the case where session was just created and state hasn't updated yet
    const existingSession = state.sessions.find(s => s.id === sessionId)
    const session: Session = existingSession || {
      id: sessionId,
      title: `Session ${sessionId.slice(0, 6)}`,
      sessionType: 'app',
      status: 'none',
      lastActivity: new Date(),
    }

    // ALWAYS set current session — this is what enables the textarea
    dispatch({ type: 'SET_CURRENT_SESSION', session })

    // Join via WebSocket
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'join_session',
        sessionId,
      }))
    }

    // Fetch chat history (might be empty for new sessions — that's fine)
    await fetchSessionMessages(sessionId)
  }, [state.sessions, fetchSessionMessages])

  const leaveSession = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'leave_session',
      }))
    }
  }, [])

  const sendMessage = useCallback((
    message: string,
    provider: string,
    model: string,
    useOwnKey: boolean
  ) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN || !state.currentSession) {
      return
    }

    // Update session title if this is the first message
    if (state.messages.length === 0) {
      dispatch({
        type: 'UPDATE_SESSION',
        sessionId: state.currentSession.id,
        updates: { title: message.slice(0, 60) + (message.length > 60 ? '...' : '') },
      })
    }

    // Add user message immediately
    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date(),
    }
    dispatch({ type: 'ADD_MESSAGE', message: userMessage })

    // Send via WebSocket
    wsRef.current.send(JSON.stringify({
      type: 'chat',
      sessionId: state.currentSession.id,
      message,
      useOwnKey,
      provider,
      model,
    }))
  }, [state.currentSession, state.messages])

  const fetchSessions = useCallback(async (type: string = 'app') => {
    const token = await getAccessToken()
    if (!token) return

    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return
    }

    try {
      const res = await fetch(`${apiUrl}/api/sessions?type=${type}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })

      if (!res.ok) {
        console.error(`Failed to fetch sessions: ${res.status}`)
        return
      }

      const data = await res.json()
      if (data.success && data.data) {
        const sessionList = Array.isArray(data.data) ? data.data : data.data.sessions || []
        dispatch({
          type: 'SET_SESSIONS',
          sessions: sessionList.map((s: any) => ({
            id: s.id,
            title: s.name || s.firstMessage || s.projectName || `Session ${s.id.slice(0, 6)}`,
            sessionType: s.type || 'app',
            status: s.containerStatus || s.container_status || 'none',
            containerPort: s.containerPort || s.container_port,
            lastActivity: new Date(s.lastActivity || s.last_activity || s.createdAt || s.created_at || Date.now()),
          })),
        })
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error)
    }
  }, [getAccessToken])

  const createSession = useCallback(async (type: string = 'app', name?: string): Promise<string | null> => {
    const token = await getAccessToken()
    if (!token) return null

    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return null
    }

    try {
      const res = await fetch(`${apiUrl}/api/sessions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, name: name || null }),
      })

      if (!res.ok) {
        console.error(`Failed to create session: ${res.status}`)
        return null
      }

      const data = await res.json()
      if (data.success && data.data?.id) {
        const session: Session = {
          id: data.data.id,
          title: 'New Session',
          sessionType: type as 'app' | 'agent',
          status: 'none',
          lastActivity: new Date(),
        }
        dispatch({ type: 'ADD_SESSION', session })
        return data.data.id
      }
    } catch (error) {
      console.error('Failed to create session:', error)
    }
    return null
  }, [getAccessToken])

  const resumeSession = useCallback(async (sessionId: string) => {
    const token = await getAccessToken()
    if (!token) return

    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return
    }

    try {
      await fetch(`${apiUrl}/api/sessions/${sessionId}/resume`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      const data = await res.json()

      if (data.success) {
        dispatch({
          type: 'UPDATE_SESSION',
          sessionId,
          updates: {
            status: data.data.containerStatus || 'running',
            containerPort: data.data.port,
          },
        })
      }
    } catch (error) {
      console.error('Failed to resume session:', error)
    }
  }, [getAccessToken])

  const stopSession = useCallback(async (sessionId: string) => {
    const token = await getAccessToken()
    if (!token) return

    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    if (!apiUrl) {
      console.warn('NEXT_PUBLIC_API_URL is not set')
      return
    }

    try {
      await fetch(`${apiUrl}/api/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      dispatch({
        type: 'UPDATE_SESSION',
        sessionId,
        updates: { status: 'stopped' },
      })
    } catch (error) {
      console.error('Failed to stop session:', error)
    }
  }, [getAccessToken])

  const clearState = useCallback(() => {
    dispatch({ type: 'SET_MESSAGES', messages: [] })
    dispatch({ type: 'SET_CURRENT_SESSION', session: null })
  }, [])

  // Connect when authenticated - persist across page navigation
  useEffect(() => {
    if (isAuthenticated && !hasConnected.current) {
      hasConnected.current = true
      connect()
      fetchSessions()
    }
    if (!isAuthenticated) {
      hasConnected.current = false
      disconnect()
    }
    // Do NOT disconnect on unmount — WS should persist across pages
    // Only disconnect on logout (when isAuthenticated becomes false)
  }, [isAuthenticated])

  // Track current session ID for reconnect
  useEffect(() => {
    currentSessionRef.current = state.currentSession?.id || null
  }, [state.currentSession])

  return (
    <ChatContext.Provider
      value={{
        ...state,
        connect,
        disconnect,
        joinSession,
        leaveSession,
        sendMessage,
        createSession,
        fetchSessions,
        resumeSession,
        stopSession,
        clearState,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}
