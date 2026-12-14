import { authOptions } from '@/lib/auth'
import getSettings from '@/utils/getSettings'
import { canViewFeature, getViewer } from '@/utils/helpers'
import { parseReport, recordProgress } from '@/utils/rewindProgress'
import { getServerSession } from 'next-auth'

export const dynamic = 'force-dynamic'

// A report is a few bytes
const MAX_BODY = 1024

// Fork: the furthest slide of their own Rewind a signed-in user has reached.
// The user is the session's, never the body's, so nobody writes another's.
export async function POST(request: Request) {
  const session = await getServerSession(authOptions)

  if (
    !session?.user?.id ||
    !canViewFeature(getSettings(), 'rewind', getViewer(session))
  ) {
    return new Response(null, { status: 401 })
  }

  const text = await request.text()

  let body: unknown

  try {
    body = text.length <= MAX_BODY ? JSON.parse(text) : null
  } catch {
    body = null
  }

  const report = parseReport(body)

  if (!report) {
    return new Response(null, { status: 400 })
  }

  try {
    await recordProgress(session.user.id, report)
  } catch {
    return new Response(null, { status: 500 })
  }

  return new Response(null, { status: 204 })
}
