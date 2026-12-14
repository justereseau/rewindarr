import { canManageSettings } from '@/lib/access'
import { getProgressEditions } from '@/utils/rewindProgressRows'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

vi.mock('@/lib/access', () => ({ canManageSettings: vi.fn() }))
vi.mock('@/utils/rewindProgressRows', () => ({ getProgressEditions: vi.fn() }))

beforeEach(() => {
  vi.mocked(canManageSettings).mockResolvedValue(true)
  vi.mocked(getProgressEditions).mockResolvedValue([])
})

describe('GET /api/settings/rewind-progress', () => {
  it('lists the editions for an admin', async () => {
    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ editions: [] })
  })

  it('hides itself from everyone else', async () => {
    vi.mocked(canManageSettings).mockResolvedValue(false)

    expect((await GET()).status).toBe(404)
    expect(getProgressEditions).not.toHaveBeenCalled()
  })
})
