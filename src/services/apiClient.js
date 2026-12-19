// Derive the API host from whatever host the page was loaded from, so the same
// build works on the owner's laptop (localhost) and on a phone on the same
// Wi-Fi (192.168.x.x / 10.x.x.x) without editing configuration.
// VITE_API_BASE_URL still wins when set, for unusual deployments.
const API_PORT = import.meta.env.VITE_API_PORT || '8080'
const derivedBaseUrl = `${window.location.protocol}//${window.location.hostname}:${API_PORT}/api/v1`
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || derivedBaseUrl
).replace(/\/$/, '')

let accessToken = null
let refreshPromise = null

export function setAccessToken(token) {
  accessToken = token
}

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}))
        if (!response.ok)
          throw new Error(
            body.detail ||
              body.message ||
              'Your session has expired. Please sign in again.',
          )
        accessToken = body.accessToken
        return body
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

async function request(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  if (options.hostelId) headers.set('X-Hostel-Id', options.hostelId)

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    })
  } catch (cause) {
    const error = new Error(
      `Cannot reach the backend at ${API_BASE_URL}. Start it and try again.`,
    )
    error.cause = cause
    throw error
  }

  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    try {
      await refreshSession()
      return request(path, options, false)
    } catch {
      accessToken = null
      window.dispatchEvent(new Event('hms:session-expired'))
    }
  }

  if (response.status === 204) return null
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new Error(
      body?.detail || body?.message || `Request failed (${response.status})`,
    )
    error.status = response.status
    error.fieldErrors = body?.fieldErrors || {}
    throw error
  }
  return body
}

export const api = {
  get: (path, options = {}) => request(path, options),
  post: (path, body, options = {}) =>
    request(path, { ...options, method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body, options = {}) =>
    request(path, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
  refreshSession,
  setAccessToken,
  baseUrl: API_BASE_URL,
}
