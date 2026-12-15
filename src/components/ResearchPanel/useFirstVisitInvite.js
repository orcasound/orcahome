import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

// Decides whether to show the research panel invite (#345).
//
// "First visit" means first time in this browser: we remember in
// localStorage that the invite was shown and never show it again. Nothing is
// sent to a server and no one is tracked to decide who is new; that is the
// accepted trade-off (a new browser or cleared storage counts as new).
export const INVITE_STORAGE_KEY = 'os_research_invite_seen'

// Wait a little so the invite does not cover the page the moment it loads:
// show it after this delay or on the first scroll, whichever comes first.
const DELAY_MS = 8000

// Never on the form itself or its success page.
export const isFormPage = (pathname) =>
  pathname.startsWith('/research-opt-in-form')

// localStorage can throw (blocked storage, some private modes). If we cannot
// read or write the flag, we cannot promise "only once", so we do not show it.
const alreadySeen = () => {
  try {
    return window.localStorage.getItem(INVITE_STORAGE_KEY) !== null
  } catch {
    return true
  }
}

export const markSeen = () => {
  try {
    window.localStorage.setItem(INVITE_STORAGE_KEY, new Date().toISOString())
    return true
  } catch {
    return false
  }
}

export default function useFirstVisitInvite() {
  const { pathname } = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    // Runs only in the browser, after the page loads: localStorage does not
    // exist while the page is built on the server.
    if (isFormPage(pathname) || alreadySeen()) return undefined

    const show = () => {
      stop()
      // Re-check: the visitor may have opened the form from the tab already.
      if (!alreadySeen() && markSeen()) setOpen(true)
    }
    const timer = setTimeout(show, DELAY_MS)
    window.addEventListener('scroll', show, { passive: true })
    // Also runs when the visitor moves to another page before it shows.
    function stop() {
      clearTimeout(timer)
      window.removeEventListener('scroll', show)
    }
    return stop
  }, [pathname])

  return { open, close: () => setOpen(false) }
}
