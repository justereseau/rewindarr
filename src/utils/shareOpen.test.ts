// Fork
import { describe, expect, it } from 'vitest'
import { isPageOpen } from './shareOpen'

function request(
  headers: Record<string, string> = {},
  query = '',
  method = 'GET',
) {
  return {
    method,
    headers: new Headers(headers),
    searchParams: new URLSearchParams(query),
  }
}

describe('isPageOpen', () => {
  it('counts a reader loading the page', () => {
    expect(isPageOpen(request())).toBe(true)
  })

  it('leaves out the router loading it ahead or its data', () => {
    expect(isPageOpen(request({ rsc: '1' }))).toBe(false)
    expect(isPageOpen(request({ 'next-router-prefetch': '1' }))).toBe(false)
    expect(isPageOpen(request({}, '_rsc=abc'))).toBe(false)
    expect(isPageOpen(request({ 'sec-purpose': 'prefetch' }))).toBe(false)
  })

  it('leaves out what is not a GET', () => {
    expect(isPageOpen(request({}, '', 'POST'))).toBe(false)
  })
})
