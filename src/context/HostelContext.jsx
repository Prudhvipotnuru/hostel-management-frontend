import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/apiClient.js'
import { useAuth } from './AuthContext.jsx'

const HostelContext = createContext(null)

export function HostelProvider({ children }) {
  const { owner } = useAuth()
  const [hostels, setHostels] = useState([])
  const [selectedHostel, setSelectedHostel] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadedOwnerId, setLoadedOwnerId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!owner) {
      setHostels([])
      setSelectedHostel(null)
      setLoadedOwnerId(null)
      return
    }
    let active = true
    setLoading(true)
    setHostels([])
    setSelectedHostel(null)
    api
      .get('/hostels')
      .then((items) => {
        if (!active) return
        setHostels(items)
        const preferredId = localStorage.getItem(`hms:selected-hostel:${owner.id}`)
        const preferred = items.find((item) => item.id === preferredId)
        setSelectedHostel(preferred || items[0] || null)
        setError('')
        setLoadedOwnerId(owner.id)
      })
      .catch((err) => {
        if (active) {
          setError(err.message)
          setLoadedOwnerId(owner.id)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [owner])

  async function refresh() {
    const items = await api.get('/hostels')
    setHostels(items)
    setSelectedHostel((prev) => items.find((h) => h.id === prev?.id) ?? prev)
  }

  function selectHostel(hostel) {
    setSelectedHostel(hostel)
    if (owner && hostel)
      localStorage.setItem(`hms:selected-hostel:${owner.id}`, hostel.id)
  }

  async function createHostel(payload) {
    const created = await api.post('/hostels', payload)
    setHostels((current) =>
      [...current, created].sort((a, b) => a.name.localeCompare(b.name)),
    )
    selectHostel(created)
    return created
  }

  const isLoading = loading || Boolean(owner && loadedOwnerId !== owner.id)
  const value = useMemo(
    () => ({
      hostels,
      selectedHostel,
      selectHostel,
      createHostel,
      refresh,
      loading: isLoading,
      error,
    }),
    [hostels, selectedHostel, isLoading, error],
  )
  return <HostelContext.Provider value={value}>{children}</HostelContext.Provider>
}

export function useHostels() {
  const value = useContext(HostelContext)
  if (!value) throw new Error('useHostels must be used inside HostelProvider')
  return value
}
