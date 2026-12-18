import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, setAccessToken } from '../services/apiClient.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [owner, setOwner] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    api
      .refreshSession()
      .then(() => api.get('/auth/me'))
      .then((profile) => {
        if (active) setOwner(profile)
      })
      .catch(() => {
        setAccessToken(null)
        if (active) setOwner(null)
      })
      .finally(() => {
        if (active) setReady(true)
      })
    const expire = () => setOwner(null)
    window.addEventListener('hms:session-expired', expire)
    return () => {
      active = false
      window.removeEventListener('hms:session-expired', expire)
    }
  }, [])

  async function login(identifier, password) {
    const result = await api.post('/auth/login', { identifier, password })
    setAccessToken(result.accessToken)
    setOwner(result.owner)
    return result.owner
  }

  async function logout() {
    try {
      await api.post('/auth/logout', {})
    } finally {
      setAccessToken(null)
      setOwner(null)
    }
  }

  const value = useMemo(() => ({ owner, ready, login, logout }), [owner, ready])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
