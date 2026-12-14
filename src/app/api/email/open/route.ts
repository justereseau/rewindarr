// Fork: the tracking pixel of the emails. It always answers with the picture,
// so a forged address can't tell what counts, and writes an event only for a
// signed one.

import { getClientIp } from '@/utils/clientIp'
import { recordActivity } from '@/utils/emailActivity'
import { PIXEL_GIF, isOpenKey, readActivityEmail } from '@/utils/emailTracking'
import getSettings from '@/utils/getSettings'
import { trace } from '@opentelemetry/api'
import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const userId = params.get('userId') ?? ''
  const email = readActivityEmail(params.get('email'))

  if (email && isOpenKey(userId, email, params.get('key'))) {
    const ip = getClientIp(req.headers, getSettings().general.clientIpHeader)

    if (ip) {
      trace.getActiveSpan()?.setAttribute('http.client_ip', ip)
    }

    await recordActivity({
      kind: 'email-opened',
      userId,
      email,
      ip: ip ?? undefined,
      userAgent: req.headers.get('user-agent') ?? undefined,
    })
  }

  return new Response(new Uint8Array(PIXEL_GIF), {
    headers: {
      'Content-Type': 'image/gif',
      'Content-Length': String(PIXEL_GIF.length),
      // Every open reaches the app, as mail apps would otherwise keep it
      'Cache-Control': 'no-store, max-age=0',
    },
  })
}
