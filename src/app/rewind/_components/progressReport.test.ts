import { describe, expect, it } from 'vitest'
import {
  getReportDelay,
  PROGRESS_DEBOUNCE_MS,
  shouldReport,
} from './progressReport'

describe('shouldReport', () => {
  it('reports only a further slide', () => {
    expect(shouldReport(0, 1, true)).toBe(true)
    expect(shouldReport(3, 4, true)).toBe(true)
    expect(shouldReport(3, 3, true)).toBe(false)
    expect(shouldReport(3, 2, true)).toBe(false)
  })

  it('waits for the stories to be in', () => {
    expect(shouldReport(0, 1, false)).toBe(false)
  })
})

describe('getReportDelay', () => {
  it('debounces, except for the last slide', () => {
    expect(getReportDelay(3, 10)).toBe(PROGRESS_DEBOUNCE_MS)
    expect(getReportDelay(10, 10)).toBe(0)
  })
})
