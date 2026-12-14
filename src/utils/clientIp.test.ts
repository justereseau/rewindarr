// Fork
import { describe, expect, it } from 'vitest'
import { getClientIp } from './clientIp'

function headers(values: Record<string, string>): Pick<Headers, 'get'> {
  return new Headers(values)
}

describe('getClientIp', () => {
  it('reads the address from the header that is set', () => {
    expect(
      getClientIp(
        headers({ 'cf-connecting-ip': '203.0.113.7' }),
        'CF-Connecting-IP',
      ),
    ).toBe('203.0.113.7')
  })

  it('takes the first address of a list, without its port', () => {
    expect(
      getClientIp(
        headers({ 'x-forwarded-for': '203.0.113.7:4711, 10.0.0.1' }),
        'x-forwarded-for',
      ),
    ).toBe('203.0.113.7')
    expect(
      getClientIp(headers({ 'x-real-ip': '[2001:db8::1]:443' }), 'x-real-ip'),
    ).toBe('2001:db8::1')
  })

  it('is null without a header set or on the request', () => {
    expect(
      getClientIp(headers({ 'cf-connecting-ip': '203.0.113.7' }), ''),
    ).toBeNull()
    expect(getClientIp(headers({}), 'cf-connecting-ip')).toBeNull()
  })

  it('is null when the header does not hold an address', () => {
    expect(
      getClientIp(
        headers({ 'cf-connecting-ip': 'not an address' }),
        'cf-connecting-ip',
      ),
    ).toBeNull()
  })
})
