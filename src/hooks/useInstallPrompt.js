import { useEffect, useState } from 'react'

/**
 * Chrome offers an install prompt we can trigger from our own button. Other
 * browsers (Safari, Firefox) do not, so `canInstall` stays false there and the
 * button stays hidden - the owner uses the browser menu instead.
 */
export function useInstallPrompt() {
  const [prompt, setPrompt] = useState(null)

  useEffect(() => {
    // already running as an installed app: nothing to offer
    if (window.matchMedia?.('(display-mode: standalone)').matches) return undefined
    const onPrompt = (event) => {
      event.preventDefault()
      setPrompt(event)
    }
    const onInstalled = () => setPrompt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function install() {
    if (!prompt) return false
    prompt.prompt()
    const choice = await prompt.userChoice
    setPrompt(null)
    return choice?.outcome === 'accepted'
  }

  return { canInstall: !!prompt, install }
}
