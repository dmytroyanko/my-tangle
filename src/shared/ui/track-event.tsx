'use client'

import { useEffect, useMemo, useRef, type ReactNode } from 'react'

import { trackEvent, type AnalyticsEvent, type AnalyticsParams } from '@/shared/lib/analytics'

// The params by content: the same data sent again from the server (a refresh) is not a new event.
function useParams(params: AnalyticsParams) {
  const key = JSON.stringify(params)
  return useMemo(() => JSON.parse(key) as AnalyticsParams, [key])
}

// Sends an analytics event once the page is shown, for server components (a product page).
export function TrackEvent({ name, params }: { name: AnalyticsEvent; params: AnalyticsParams }) {
  const data = useParams(params)
  useEffect(() => {
    trackEvent(name, data)
  }, [name, data])
  return null
}

// Sends an analytics event once its content comes into view (a product list further down the page), so a
// list counts as seen only when the visitor reached it.
export function TrackInView({
  name,
  params,
  children,
  className,
}: {
  name: AnalyticsEvent
  params: AnalyticsParams
  children: ReactNode
  className?: string
}) {
  const data = useParams(params)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        trackEvent(name, data)
      },
      // Once the list's top is above the screen's lower 30%, whatever the list's height.
      { rootMargin: '0px 0px -30% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [name, data])
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
