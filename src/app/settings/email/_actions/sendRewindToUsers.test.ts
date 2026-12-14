// Fork
import { canManageEmail } from '@/lib/access'
import { Settings } from '@/types/settings'
import { DEFAULT_SETTINGS } from '@/utils/constants'
import { EmailRecipient, getEmailRecipients } from '@/utils/emailRecipients'
import { sendRewindEmails } from '@/utils/emailSend'
import getSettings from '@/utils/getSettings'
import { recordRewindEmailsRun } from '@/utils/rewindRelease'
import { cloneDeep } from 'lodash'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sendRewindToUsers } from './sendRewindToUsers'

vi.mock('@/lib/access', () => ({ canManageEmail: vi.fn() }))
vi.mock('@/utils/getSettings', () => ({ default: vi.fn() }))
vi.mock('@/utils/emailRecipients', () => ({ getEmailRecipients: vi.fn() }))
vi.mock('@/utils/emailSend', () => ({ sendRewindEmails: vi.fn() }))
vi.mock('@/utils/rewindRelease', () => ({ recordRewindEmailsRun: vi.fn() }))
vi.mock('@/utils/emailIntl', () => ({
  getEmailIntl: vi.fn(async () => ({ timeZone: 'UTC' })),
}))
// The key and its values stand in for the text
vi.mock('next-intl/server', () => ({
  getTranslations: vi.fn(
    async () => (key: string, values?: Record<string, number>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
  ),
}))

function recipient(
  id: string,
  fields: Partial<EmailRecipient>,
): EmailRecipient {
  return {
    id,
    name: `User ${id}`,
    thumb: null,
    customAddress: '',
    foundAddress: '',
    address: `${id}@example.com`,
    isSubscribed: true,
    isInvited: true,
    ...fields,
  }
}

let settings: Settings

beforeEach(() => {
  vi.clearAllMocks()
  settings = cloneDeep(DEFAULT_SETTINGS)
  settings.rewind.isActive = true
  settings.rewind.isAdminOnly = false
  settings.email.smtpHost = 'smtp.example.com'
  settings.email.fromAddress = 'rewindarr@example.com'
  vi.mocked(getSettings).mockReturnValue(settings)
  vi.mocked(canManageEmail).mockResolvedValue(true)
  vi.mocked(getEmailRecipients).mockResolvedValue([
    recipient('1', {}),
    recipient('2', { address: '' }),
    recipient('3', { isInvited: false }),
    recipient('4', {}),
  ])
  vi.mocked(sendRewindEmails).mockImplementation(async (_, userIds) => ({
    status: 'done',
    outcomes: userIds.map((userId) => ({
      userId,
      name: `User ${userId}`,
      status: 'sent' as const,
    })),
  }))
})

describe('sendRewindToUsers', () => {
  it('sends nothing to anyone but an admin', async () => {
    vi.mocked(canManageEmail).mockResolvedValue(false)

    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'error',
      message: 'notAllowed',
    })
    expect(sendRewindEmails).not.toHaveBeenCalled()
  })

  it('sends nothing when the invites cannot go out', async () => {
    settings.rewind.isAdminOnly = true

    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'error',
      message: 'rewindNotShared',
    })
    expect(sendRewindEmails).not.toHaveBeenCalled()
  })

  it('sends nothing without a mail server', async () => {
    settings.email.smtpHost = ''

    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'error',
      message: 'mailServerMissing',
    })
    expect(sendRewindEmails).not.toHaveBeenCalled()
  })

  it('sends to exactly the invited users with an address among those asked', async () => {
    const result = await sendRewindToUsers(['4', '3', '2', '99', '1'])

    expect(sendRewindEmails).toHaveBeenCalledWith(settings, ['1', '4'])
    expect(result.status).toBe('success')
    expect(result.outcomes?.map(({ userId }) => userId)).toEqual(['1', '4'])
  })

  it('answers that nobody is left when none of them can be sent to', async () => {
    await expect(sendRewindToUsers(['2', '3'])).resolves.toMatchObject({
      status: 'error',
      message: 'nobody',
    })
    expect(sendRewindEmails).not.toHaveBeenCalled()
    expect(recordRewindEmailsRun).not.toHaveBeenCalled()
  })

  it('records the run, as the release day does', async () => {
    await sendRewindToUsers(['1', '4'])

    expect(recordRewindEmailsRun).toHaveBeenCalledWith(
      expect.objectContaining({ sent: 2, failed: 0, skipped: 0 }),
    )
  })

  it('reports a failed send as an error, and records it', async () => {
    vi.mocked(sendRewindEmails).mockResolvedValue({
      status: 'done',
      outcomes: [
        { userId: '1', name: 'User 1', status: 'sent' },
        {
          userId: '4',
          name: 'User 4',
          status: 'failed',
          reason: 'mailUnableToConnect',
        },
      ],
    })

    await expect(sendRewindToUsers(['1', '4'])).resolves.toMatchObject({
      status: 'error',
    })
    expect(recordRewindEmailsRun).toHaveBeenCalledWith(
      expect.objectContaining({ sent: 1, failed: 1 }),
    )
  })

  it('records why nothing could be sent', async () => {
    vi.mocked(sendRewindEmails).mockResolvedValue({
      status: 'error',
      error: 'historyReading',
    })

    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'error',
      message: 'historyReading',
    })
    expect(recordRewindEmailsRun).toHaveBeenCalledWith(
      expect.objectContaining({ sent: 0, error: 'historyReading' }),
    )
  })

  it('does not run twice at once, and frees the lock after', async () => {
    let finish: () => void = () => {}

    vi.mocked(sendRewindEmails).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ status: 'done', outcomes: [] })
        }),
    )

    const first = sendRewindToUsers(['1'])

    await vi.waitFor(() => expect(sendRewindEmails).toHaveBeenCalled())
    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'error',
      message: 'alreadyRunning',
    })
    finish()
    await first
    await expect(sendRewindToUsers(['1'])).resolves.toMatchObject({
      status: 'success',
    })
  })
})
