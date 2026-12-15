import { useRouter } from 'next/router'
import { useEffect } from 'react'

import { pushToDataLayer } from './gtm'

const THRESHOLDS = [25, 50, 75, 90]

const pathOf = (url: string): string => url.split(/[?#]/)[0]

// Sends scroll_depth { percent, page } the first time a visitor passes 25%,
// 50%, 75% and 90% of the page height (#505). Each threshold fires once per
// page view; a navigation to another path starts over from the top (filter or
// page changes in the query string keep the same page view). Pages that fit
// on the screen send nothing. One passive listener, throttled to one check per
// animation frame, so scrolling is not slowed down; it never changes scrolling,
// focus or what screen readers announce.
export default function useScrollDepth(): void {
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    let sent = new Set<number>()
    let page = window.location.pathname
    let frame = 0

    const check = () => {
      frame = 0
      const doc = document.documentElement
      const scrollable = doc.scrollHeight - window.innerHeight
      if (scrollable <= 0) return
      const percent =
        ((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100
      for (const threshold of THRESHOLDS) {
        if (percent >= threshold && !sent.has(threshold)) {
          sent.add(threshold)
          pushToDataLayer('scroll_depth', { percent: threshold, page })
        }
      }
    }

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check)
    }

    const onRouteChange = (url: string) => {
      const next = pathOf(url)
      if (next === page) return
      page = next
      sent = new Set<number>()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    router.events.on('routeChangeComplete', onRouteChange)
    return () => {
      window.removeEventListener('scroll', onScroll)
      router.events.off('routeChangeComplete', onRouteChange)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [router.events])
}
