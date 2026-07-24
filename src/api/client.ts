import axios, {
  AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { ApiErrorResponse, ApiRequestParams, ApiResponse, ApiResult } from '@/types'
import {
  clearStoredAccessToken,
  getStoredAccessToken,
  notifyAuthExpired,
  setStoredAccessToken,
} from '@/utils/authSession'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  skipAuthRefresh?: boolean
}

type ApiClientRequestConfig = AxiosRequestConfig & {
  skipAuthRefresh?: boolean
}

interface RefreshResponse {
  accessToken: string
}

const UNSAFE_SERVER_MESSAGE_PATTERN = /(sql|jdbc|hibernate|database|db\s|constraint|relation|table|column|stack|trace|exception|java\.|org\.|com\.|select\s|insert\s|update\s|delete\s+from|데이터베이스|테이블|컬럼)/i

function safeServerMessage(message: unknown) {
  if (typeof message !== 'string') return null
  const normalizedMessage = message.trim()
  if (!normalizedMessage || UNSAFE_SERVER_MESSAGE_PATTERN.test(normalizedMessage)) return null
  return normalizedMessage
}

function isPublicAuthRequest(url?: string) {
  return url === '/auth/login' || url === '/auth/reissue'
}

export class ApiError extends Error {
  status: number | null
  errorCode: string | null
  details: unknown

  constructor(message: string, options: {
    status?: number | null
    errorCode?: string | null
    details?: unknown
  } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status ?? null
    this.errorCode = options.errorCode ?? null
    this.details = options.details
  }
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

httpClient.interceptors.request.use((config) => {
  const accessToken = getStoredAccessToken()

  if (accessToken && !isPublicAuthRequest(config.url)) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken() {
  const response = await axios.post<ApiResponse<RefreshResponse>>(
    `${API_BASE_URL}/auth/reissue`,
    null,
    { withCredentials: true },
  )

  const tokens = response.data.data
  setStoredAccessToken(tokens.accessToken)

  return tokens.accessToken
}

function clearStoredAuth() {
  clearStoredAccessToken()
  localStorage.removeItem('authUser')
  notifyAuthExpired()
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryRequestConfig | undefined
    const isUnauthorized = error.response?.status === 401
    const isForbidden = error.response?.status === 403
    const isPublicAuthEndpoint = isPublicAuthRequest(originalRequest?.url)

    if (isUnauthorized) {
      console.warn('API 401 Unauthorized 응답', {
        method: originalRequest?.method?.toUpperCase(),
        url: originalRequest?.url,
        status: error.response?.status,
      })
    }

    if (isForbidden) {
      console.error('API 403 Forbidden 응답', {
        method: originalRequest?.method?.toUpperCase(),
        url: originalRequest?.url,
        status: error.response?.status,
      })
    }

    if (
      isUnauthorized
      && originalRequest
      && !originalRequest._retry
      && !originalRequest.skipAuthRefresh
      && !isPublicAuthEndpoint
    ) {
      originalRequest._retry = true

      try {
        refreshPromise ??= refreshAccessToken().finally(() => {
          refreshPromise = null
        })

        const accessToken = await refreshPromise
        originalRequest.headers.Authorization = `Bearer ${accessToken}`
        return httpClient(originalRequest)
      } catch {
        clearStoredAuth()
      }
    }

    const responseBody = error.response?.data
    const message = safeServerMessage(responseBody?.message)
      ?? '요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.'

    return Promise.reject(new ApiError(message, {
      status: error.response?.status ?? null,
      errorCode: responseBody?.errorCode ?? null,
      details: responseBody,
    }))
  },
)

async function request<T>(config: AxiosRequestConfig): ApiResult<T> {
  const response = await httpClient.request<ApiResponse<T>>(config)
  return response.data
}

interface ApiClient {
  get<TResponse>(url: string, params?: ApiRequestParams, config?: ApiClientRequestConfig): ApiResult<TResponse>
  post<TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig): ApiResult<TResponse>
  put<TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig): ApiResult<TResponse>
  patch<TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig): ApiResult<TResponse>
  delete<TResponse = null>(url: string, config?: ApiClientRequestConfig): ApiResult<TResponse>
  upload<TResponse>(url: string, formData: FormData, config?: ApiClientRequestConfig): ApiResult<TResponse>
  download(url: string, config?: ApiClientRequestConfig): Promise<Blob>
}

export const api: ApiClient = {
  get: <TResponse>(url: string, params?: ApiRequestParams, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'GET', url, params }),

  post: <TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'POST', url, data }),

  put: <TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'PUT', url, data }),

  patch: <TResponse, TRequest = unknown>(url: string, data?: TRequest, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'PATCH', url, data }),

  delete: <TResponse = null>(url: string, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'DELETE', url }),

  upload: <TResponse>(url: string, formData: FormData, config?: ApiClientRequestConfig) =>
    request<TResponse>({ ...config, method: 'POST', url, data: formData }),

  download: async (url: string, config?: ApiClientRequestConfig): Promise<Blob> => {
    const response = await httpClient.get<Blob>(url, {
      ...config,
      responseType: 'blob',
    })
    return response.data
  },
}

export default api
