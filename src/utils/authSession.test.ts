import { describe, expect, it, vi } from 'vitest'

import {
  AUTH_EXPIRED_EVENT,
  AUTH_TOKEN_REFRESHED_EVENT,
  clearStoredAccessToken,
  getStoredAccessToken,
  notifyAuthExpired,
  setStoredAccessToken,
} from './authSession'

describe('authSession', () => {
  it('stores access token in sessionStorage and clears legacy localStorage tokens', () => {
    localStorage.setItem('accessToken', 'legacy-access-token')
    localStorage.setItem('refreshToken', 'legacy-refresh-token')

    setStoredAccessToken('new-access-token')

    expect(sessionStorage.getItem('accessToken')).toBe('new-access-token')
    expect(localStorage.getItem('accessToken')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(getStoredAccessToken()).toBe('new-access-token')
  })

  it('falls back to legacy localStorage access token before migration', () => {
    localStorage.setItem('accessToken', 'legacy-access-token')

    expect(getStoredAccessToken()).toBe('legacy-access-token')
  })

  it('clears access token from sessionStorage and legacy localStorage', () => {
    sessionStorage.setItem('accessToken', 'session-access-token')
    localStorage.setItem('accessToken', 'legacy-access-token')
    localStorage.setItem('refreshToken', 'legacy-refresh-token')

    clearStoredAccessToken()

    expect(sessionStorage.getItem('accessToken')).toBeNull()
    expect(localStorage.getItem('accessToken')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
  })

  it('dispatches token refreshed and auth expired browser events', () => {
    const tokenRefreshedListener = vi.fn()
    const authExpiredListener = vi.fn()
    window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, tokenRefreshedListener)
    window.addEventListener(AUTH_EXPIRED_EVENT, authExpiredListener)

    setStoredAccessToken('event-access-token')
    notifyAuthExpired()

    expect(tokenRefreshedListener).toHaveBeenCalledTimes(1)
    expect(authExpiredListener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_TOKEN_REFRESHED_EVENT, tokenRefreshedListener)
    window.removeEventListener(AUTH_EXPIRED_EVENT, authExpiredListener)
  })
})
