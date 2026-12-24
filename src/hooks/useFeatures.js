import { useAuth } from '../context/AuthContext.jsx'

/**
 * The optional features this owner has been sold. An absent key means the
 * feature is not part of his deal - the backend refuses it too.
 */
export function useFeatures() {
  const { owner } = useAuth()
  const features = owner?.features || []
  return {
    features,
    has: (key) => features.includes(key),
  }
}
