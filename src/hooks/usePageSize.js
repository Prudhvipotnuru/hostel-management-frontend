import { useEffect, useState } from 'react'

// Pick a page size that suits the viewport: fewer rows on a phone so the pager
// is reachable without a long scroll, more on a laptop where rows fit comfortably.
const MOBILE_QUERY = '(max-width: 760px)'

export function usePageSize(desktopSize, mobileSize) {
  const [size, setSize] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches
      ? mobileSize
      : desktopSize,
  )

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const apply = (matches) => setSize(matches ? mobileSize : desktopSize)
    apply(media.matches)
    const onChange = (event) => apply(event.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [desktopSize, mobileSize])

  return size
}
