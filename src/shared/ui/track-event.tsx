'use client'

import { useEffect, useMemo } from 'react'

import { trackEvent, type AnalyticsEvent, type AnalyticsParams } from '@/shared/lib/analytics'

// Sends an analytics event once the page is shown, for server components (a product page, a product list).
export function TrackEvent({ name, params }: { name: AnalyticsEvent; params: AnalyticsParams }) {
  // By content: the same data sent again from the server (a refresh) is not a new view.
  const key = JSON.stringify(params)
  const data = useMemo(() => JSON.parse(key) as AnalyticsParams, [key])
  useEffect(() => {
    trackEvent(name, data)
  }, [name, data])
  return null
}
