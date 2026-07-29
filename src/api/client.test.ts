import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

import api from './client'

const API_BASE = '*/api/v1'

const server = setupServer()

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})

describe('api client auth flow', () => {
  it('attaches the stored access token to authenticated requests', async () => {
    sessionStorage.setItem('accessToken', 'stored-access-token')
    let authorizationHeader: string | null = null

    server.use(
      http.get(`${API_BASE}/members/me`, ({ request }) => {
        authorizationHeader = request.headers.get('Authorization')
        return HttpResponse.json({
          status: 200,
          errorCode: null,
          message: 'ok',
          data: { memberId: 'member-1' },
        })
      }),
    )

    await api.get<{ memberId: string }>('/members/me')

    expect(authorizationHeader).toBe('Bearer stored-access-token')
  })

  it('refreshes token once and retries the original request after a 401 response', async () => {
    sessionStorage.setItem('accessToken', 'expired-access-token')
    let protectedRequestCount = 0
    let refreshRequestCount = 0

    server.use(
      http.get(`${API_BASE}/protected-resource`, ({ request }) => {
        protectedRequestCount += 1

        if (request.headers.get('Authorization') === 'Bearer refreshed-access-token') {
          return HttpResponse.json({
            status: 200,
            errorCode: null,
            message: 'ok',
            data: { value: 'retried' },
          })
        }

        return HttpResponse.json({
          status: 401,
          errorCode: 'UNAUTHORIZED',
          message: 'expired',
          data: null,
        }, { status: 401 })
      }),
      http.post(`${API_BASE}/auth/reissue`, () => {
        refreshRequestCount += 1
        return HttpResponse.json({
          status: 200,
          errorCode: null,
          message: 'reissued',
          data: { accessToken: 'refreshed-access-token' },
        })
      }),
    )

    const response = await api.get<{ value: string }>('/protected-resource')

    expect(response.data.value).toBe('retried')
    expect(protectedRequestCount).toBe(2)
    expect(refreshRequestCount).toBe(1)
    expect(sessionStorage.getItem('accessToken')).toBe('refreshed-access-token')
  })

  it('deduplicates simultaneous token refresh requests', async () => {
    sessionStorage.setItem('accessToken', 'expired-access-token')
    let protectedRequestCount = 0
    let refreshRequestCount = 0

    server.use(
      http.get(`${API_BASE}/parallel-resource`, ({ request }) => {
        protectedRequestCount += 1

        if (request.headers.get('Authorization') === 'Bearer refreshed-access-token') {
          return HttpResponse.json({
            status: 200,
            errorCode: null,
            message: 'ok',
            data: { value: 'retried' },
          })
        }

        return HttpResponse.json({
          status: 401,
          errorCode: 'UNAUTHORIZED',
          message: 'expired',
          data: null,
        }, { status: 401 })
      }),
      http.post(`${API_BASE}/auth/reissue`, async () => {
        refreshRequestCount += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return HttpResponse.json({
          status: 200,
          errorCode: null,
          message: 'reissued',
          data: { accessToken: 'refreshed-access-token' },
        })
      }),
    )

    await Promise.all([
      api.get<{ value: string }>('/parallel-resource'),
      api.get<{ value: string }>('/parallel-resource'),
      api.get<{ value: string }>('/parallel-resource'),
    ])

    expect(protectedRequestCount).toBe(6)
    expect(refreshRequestCount).toBe(1)
  })
})
