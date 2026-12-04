import { AUTH_TOKEN_STORAGE_KEY } from './config.js'
import { friendlyErrorFromApi } from './errors.js'
import {
  clearAuthToken,
  clearInviteCode,
  getInviteCode,
  getAuthToken as getSessionAuthToken,
  setAuthToken,
} from './session.js'

function replaceInvitePathInHistory() {
  const joinIndex = location.pathname.lastIndexOf('/join/')
  if (joinIndex < 0) return

  const basePath = location.pathname.slice(0, joinIndex) || '/'
  const nextUrl = `${basePath}${location.search || ''}${location.hash || ''}`
  history.replaceState(null, '', nextUrl)
}

export function createAuthManager(apiClient) {
  function loadStoredAuthToken() {
    try {
      return sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || ''
    } catch {
      return ''
    }
  }

  function saveStoredAuthToken(token) {
    try {
      // Keep auth in sessionStorage to survive refreshes without persisting across
      // browser restarts or unrelated tabs on this origin.
      sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
    } catch {
      // noop
    }
  }

  function clearStoredAuthToken() {
    try {
      sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    } catch {
      // noop
    }
  }

  function clearAuthState() {
    clearAuthToken()
    clearStoredAuthToken()
  }

  function applyAuthToken(token, { persist = true } = {}) {
    if (!setAuthToken(token)) return false
    if (persist) saveStoredAuthToken(token)
    return true
  }

  async function checked(context, res) {
    if (res.ok) return res
    const json = await res.json().catch(() => null)
    if (res.status === 401) clearAuthState()
    const { user } = friendlyErrorFromApi({ status: res.status, json, context })
    const error = new Error(user)
    error.status = res.status
    throw error
  }

  async function authenticate(context, response) {
    const res = await checked(context, response)
    const data = await res.json()
    if (!data?.token || !applyAuthToken(data.token))
      throw new Error('Unable to open the session. Try again.')
  }

  async function ensureSessionIdentity() {
    const inviteCode = getInviteCode()
    if (inviteCode) {
      await authenticate('Invite accept', await apiClient.acceptInvite(inviteCode))
      clearInviteCode()
      replaceInvitePathInHistory()
      return
    }

    const storedToken = loadStoredAuthToken()
    if (storedToken) {
      if (applyAuthToken(storedToken, { persist: false })) {
        return true
      }
      clearAuthState()
    }

    await authenticate('Session init', await apiClient.createToken())
  }

  async function runAuthedRequest(context, requestFn) {
    const token = getSessionAuthToken()
    if (!token) throw new Error('Your session has ended. Reload the page to start again.')
    return checked(context, await requestFn(token))
  }

  return { ensureSessionIdentity, clearAuthState, runAuthedRequest }
}
