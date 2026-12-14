import { canManageSettings } from '@/lib/access'
import { getProgressEditions } from '@/utils/rewindProgressRows'

export const dynamic = 'force-dynamic'

// Fork: how far each user has read their Rewind, for the admin page. Under
// /api/settings, so a proxy that blocks it publicly blocks this too.
export async function GET() {
  if (!(await canManageSettings())) {
    return new Response(null, { status: 404 })
  }

  return Response.json({ editions: await getProgressEditions() })
}
