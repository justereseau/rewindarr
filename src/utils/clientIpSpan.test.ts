// Fork
import { trace } from '@opentelemetry/api'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setClientIpOnSpan } from './clientIpSpan'

function mockSpan() {
  const span = { setAttribute: vi.fn() }

  vi.spyOn(trace, 'getActiveSpan').mockReturnValue(
    span as unknown as ReturnType<typeof trace.getActiveSpan>,
  )

  return span
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('setClientIpOnSpan', () => {
  it('sets the address of the header on the active span', () => {
    const span = mockSpan()

    setClientIpOnSpan(
      new Headers({ 'cf-connecting-ip': '203.0.113.7' }),
      'CF-Connecting-IP',
    )

    expect(span.setAttribute).toHaveBeenCalledWith(
      'http.client_ip',
      '203.0.113.7',
    )
  })

  it('sets nothing without a header set, on the request, or an address in it', () => {
    const span = mockSpan()

    setClientIpOnSpan(new Headers({ 'x-real-ip': '203.0.113.7' }), '')
    setClientIpOnSpan(new Headers(), 'x-real-ip')
    setClientIpOnSpan(
      new Headers({ 'x-real-ip': 'not an address' }),
      'x-real-ip',
    )
    setClientIpOnSpan(new Headers({ 'x-real-ip': '203.0.113.7' }), undefined)

    expect(span.setAttribute).not.toHaveBeenCalled()
  })

  it('does nothing when no span is active', () => {
    vi.spyOn(trace, 'getActiveSpan').mockReturnValue(undefined)

    expect(() =>
      setClientIpOnSpan(
        new Headers({ 'x-real-ip': '203.0.113.7' }),
        'x-real-ip',
      ),
    ).not.toThrow()
  })
})
