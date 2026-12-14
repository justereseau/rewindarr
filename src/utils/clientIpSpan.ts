// Fork: the visitor's address on the request's trace

import { trace } from '@opentelemetry/api'
import { getClientIp } from './clientIp'

export const CLIENT_IP_ATTRIBUTE = 'http.client_ip'

// Next.js runs the proxy inside its `middleware` span, which is exported with
// the request's trace. With tracing off there's no active span and nothing
// happens.
export function setClientIpOnSpan(
  headers: Pick<Headers, 'get'>,
  header: string | undefined,
) {
  const span = trace.getActiveSpan()

  if (!span) {
    return
  }

  const ip = getClientIp(headers, header)

  if (ip) {
    span.setAttribute(CLIENT_IP_ATTRIBUTE, ip)
  }
}
