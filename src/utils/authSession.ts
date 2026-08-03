export const AUTH_EXPIRED_EVENT = 'asset-ieum:auth-expired'
export const AUTH_TOKEN_REFRESHED_EVENT = 'asset-ieum:auth-token-refreshed'

const ACCESS_TOKEN_KEY = 'accessToken'
const LEGACY_REFRESH_TOKEN_KEY = 'refreshToken'

function canUseBrowserStorage() {
  return typeof window !== 'undefined'
}

export function getStoredAccessToken() {
  if (!canUseBrowserStorage()) return null

  return sessionStorage.getItem(ACCESS_TOKEN_KEY)
    ?? localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function setStoredAccessToken(token: string) {
  if (!canUseBrowserStorage()) return

  sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY)
  window.dispatchEvent(new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT, {
    detail: { accessToken: token },
  }))
}

export function clearStoredAccessToken() {
  if (!canUseBrowserStorage()) return

  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY)
}

export function notifyAuthExpired() {
  if (!canUseBrowserStorage()) return

  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
}
