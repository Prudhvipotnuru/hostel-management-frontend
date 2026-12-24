import { Navigate } from 'react-router'
import { useFeatures } from '../hooks/useFeatures.js'

/**
 * A route this owner was not sold is not a screen he can reach by typing the
 * address - it sends him back to the overview.
 */
export function RequireFeature({ feature, children }) {
  const { has } = useFeatures()
  return has(feature) ? children : <Navigate to="/" replace />
}
