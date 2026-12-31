import { httpErrorMessage, parseRetryAfter } from './httpErrors'
import type {
  ChatRequest,
  ChatResponse,
  ConversationDetail,
  ConversationSummary,
} from '../types/chat'

export class ApiError extends Error {
  readonly status?: number
  /** Seconds from the `Retry-After` header of a 429, when the API sent one. */
  readonly retryAfterSeconds: number | null

  constructor(message: string, status?: number, retryAfterSeconds: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }

  /** The conversation does not exist for this session (API restarted, cookie changed...). */
  get isConversationGone(): boolean {
    return this.status === 404
  }
}

const configuredUrl = import.meta.env.VITE_API_URL?.trim()

export const API_BASE_URL = (
  configuredUrl || 'http://localhost:8000'
).replace(/\/+$/, '')

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    })
  } catch {
    throw new ApiError(
      'Não foi possível conectar à API do Ocean. Verifique sua conexão e a URL da API.',
    )
  }

  if (!response.ok) {
    let detail: string | undefined
    try {
      const body = (await response.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      // Keep the status-based fallback for non-JSON error responses.
    }
    const retryAfter = parseRetryAfter(response.headers.get('Retry-After'))
    throw new ApiError(
      httpErrorMessage(response.status, retryAfter, detail),
      response.status,
      retryAfter,
    )
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  sendChat(payload: ChatRequest): Promise<ChatResponse> {
    return request<ChatResponse>('/api/v1/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  listConversations(): Promise<ConversationSummary[]> {
    return request<ConversationSummary[]>('/api/v1/conversations')
  },
  getConversation(id: string): Promise<ConversationDetail> {
    return request<ConversationDetail>(
      `/api/v1/conversations/${encodeURIComponent(id)}`,
    )
  },
  deleteConversation(id: string): Promise<void> {
    return request<void>(`/api/v1/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
}
