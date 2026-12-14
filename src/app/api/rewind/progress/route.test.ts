import { DEFAULT_SETTINGS } from '@/utils/constants'
import getSettings from '@/utils/getSettings'
import { recordProgress } from '@/utils/rewindProgress'
import { cloneDeep } from 'lodash'
import { getServerSession } from 'next-auth'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('@/utils/getSettings', () => ({ default: vi.fn() }))
vi.mock('@/utils/rewindProgress', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utils/rewindProgress')>()),
  recordProgress: vi.fn(),
}))

function post(body: unknown) {
  return POST(
    new Request('http://localhost/api/rewind/progress', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )
}

beforeEach(() => {
  vi.mocked(recordProgress).mockReset().mockResolvedValue()
  vi.mocked(getSettings).mockReturnValue(cloneDeep(DEFAULT_SETTINGS))
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: '42', isAdmin: false },
  } as never)
})

describe('POST /api/rewind/progress', () => {
  it('records the session user own progress', async () => {
    const response = await post({ period: '2025', slide: 4, total: 20 })

    expect(response.status).toBe(204)
    expect(recordProgress).toHaveBeenCalledWith('42', {
      period: '2025',
      slide: 4,
      total: 20,
    })
  })

  it('ignores a user ID in the body', async () => {
    await post({ period: '2025', slide: 4, total: 20, userId: '1' })

    expect(vi.mocked(recordProgress).mock.calls[0][0]).toBe('42')
  })

  it('refuses without a session', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null)

    expect((await post({ period: '2025', slide: 1, total: 2 })).status).toBe(
      401,
    )
    expect(recordProgress).not.toHaveBeenCalled()
  })

  it.each(['not json', { period: 'x', slide: 1, total: 2 }, 'x'.repeat(2000)])(
    'rejects a bad body',
    async (body) => {
      expect((await post(body)).status).toBe(400)
      expect(recordProgress).not.toHaveBeenCalled()
    },
  )
})
