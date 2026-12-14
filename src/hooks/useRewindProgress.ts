'use client'

import {
  getReportDelay,
  shouldReport,
} from '@/app/rewind/_components/progressReport'
import { useEffect, useRef } from 'react'

// Fork: tells the server how far the viewer has read their Rewind, debounced
// and only when the furthest slide moves on. Without a period (someone else's
// Rewind, or a visitor with no account) nothing is sent.
export default function useRewindProgress(
  period: string | undefined,
  index: number,
  total: number,
  isReady: boolean,
) {
  const furthestRef = useRef(0)
  const sentRef = useRef(0)
  const slide = index + 1

  useEffect(() => {
    furthestRef.current = Math.max(furthestRef.current, slide)

    const furthest = furthestRef.current

    if (!period || !shouldReport(sentRef.current, furthest, isReady)) {
      return
    }

    const timer = setTimeout(
      () => {
        const report = { period, slide: furthest, total }

        sentRef.current = furthest
        fetch('/api/rewind/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(report),
          keepalive: true,
        }).catch(() => {
          // Sent again with the next slide
          sentRef.current = Math.min(sentRef.current, furthest - 1)
        })
      },
      getReportDelay(furthest, total),
    )

    return () => clearTimeout(timer)
  }, [period, slide, total, isReady])
}
