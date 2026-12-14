import { describe, expect, it } from 'vitest'
import { applyReport, parseReport } from './rewindProgress'

const T1 = new Date('2026-01-01T10:00:00Z')
const T2 = new Date('2026-01-02T10:00:00Z')

describe('parseReport', () => {
  it('accepts a slide within the total', () => {
    expect(parseReport({ period: '2025', slide: 3, total: 20 })).toEqual({
      period: '2025',
      slide: 3,
      total: 20,
    })
    expect(
      parseReport({ period: 'rolling', slide: 1, total: 1 }),
    ).not.toBeNull()
  })

  it.each([
    null,
    'x',
    [],
    { period: '25', slide: 1, total: 2 },
    { period: '2025', slide: 0, total: 2 },
    { period: '2025', slide: 3, total: 2 },
    { period: '2025', slide: 1.5, total: 2 },
    { period: '2025', slide: '1', total: 2 },
    { period: '2025', slide: 1, total: 501 },
    { period: '../x', slide: 1, total: 2 },
  ])('rejects %j', (body) => {
    expect(parseReport(body)).toBeNull()
  })
})

describe('applyReport', () => {
  it('starts an entry', () => {
    expect(applyReport(undefined, { slide: 2, total: 10 }, T1)).toEqual({
      slide: 2,
      total: 10,
      isCompleted: false,
      firstAt: T1.toISOString(),
      lastAt: T1.toISOString(),
    })
  })

  it('never moves back and keeps the first visit', () => {
    const first = applyReport(undefined, { slide: 5, total: 10 }, T1)
    const next = applyReport(first, { slide: 3, total: 10 }, T2)

    expect(next.slide).toBe(5)
    expect(next.firstAt).toBe(T1.toISOString())
    expect(next.lastAt).toBe(T2.toISOString())
  })

  it('completes on the last slide and stays complete', () => {
    const done = applyReport(undefined, { slide: 10, total: 10 }, T1)
    const later = applyReport(done, { slide: 2, total: 12 }, T2)

    expect(done.isCompleted).toBe(true)
    expect(later.isCompleted).toBe(true)
    expect(later.total).toBe(12)
  })

  it('caps the slide at a smaller total', () => {
    const first = applyReport(undefined, { slide: 9, total: 10 }, T1)

    expect(applyReport(first, { slide: 1, total: 8 }, T2).slide).toBe(8)
  })
})
