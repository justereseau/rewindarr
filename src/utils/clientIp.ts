// Fork: the visitor's address, from the header a proxy passes it in

import { isIP } from 'net'

// `1.2.3.4`, `1.2.3.4:5678`, `[::1]:5678` or a list of them, as proxies write
// them
function clean(value: string): string {
  const first = value.split(',')[0].trim()
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(first)

  if (bracketed) {
    return bracketed[1]
  }

  return /^\d+\.\d+\.\d+\.\d+:\d+$/.test(first) ? first.split(':')[0] : first
}

// Null without a header set, without it on the request, or when what it holds
// isn't an address, so a forged value never lands in the logs
export function getClientIp(
  headers: Pick<Headers, 'get'>,
  header: string | undefined,
): string | null {
  const name = header?.trim().toLowerCase()

  if (!name) {
    return null
  }

  const value = headers.get(name)
  const address = value ? clean(value) : ''

  return isIP(address) ? address : null
}
