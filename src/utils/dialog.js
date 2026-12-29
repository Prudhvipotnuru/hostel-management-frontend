import { useEffect, useRef } from 'react'

/**
 * Close a dialog the way people expect: a tap on the dark area around it, or
 * Escape. Spread the returned props on the backdrop, never on the card.
 */
export function useDialogClose(onClose) {
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') close.current?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return {
    onClick: (event) => {
      if (event.target === event.currentTarget) close.current?.()
    },
  }
}
