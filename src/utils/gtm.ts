declare global {
  interface Window {
    gtag: (...args: unknown[]) => void
  }
}

export const pushToDataLayer = (
  event: string,
  params?: Record<string, unknown>
): void => {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', event, params)
  }
}

// Link clicks inside content (post bodies, tables, headers, archive pages).
// The event name follows the existing ones: external_link_click for other
// sites and mailto, jump_link_click for #anchors on the same page, and
// internal_link_click for other pages on this site. `page` defaults to the
// current path. Never awaited and never stops the link.
export const trackLinkClick = (
  href: string,
  params?: Record<string, unknown>
): void => {
  const event = /^(https?:|mailto:)/i.test(href)
    ? 'external_link_click'
    : href.startsWith('#')
    ? 'jump_link_click'
    : 'internal_link_click'
  pushToDataLayer(event, {
    destination: href,
    page: typeof window !== 'undefined' ? window.location.pathname : undefined,
    ...params,
  })
}
