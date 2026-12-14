// Fork: how far each user has read their Rewind, in `config/rewind-progress.json`:
// by edition, then by user, the furthest slide reached, how many there are,
// and when they first and last opened it

import fs from 'fs/promises'
import path from 'path'
import { getErrorCode, replaceFile } from './files'

export const REWIND_PROGRESS_PATH = path.join(
  process.cwd(),
  'config/rewind-progress.json',
)

const VERSION = 1
// An edition's year, or the periods that aren't one
const PERIOD_KEY = /^(\d{4}|rolling)$/
const MAX_SLIDES = 500

export type RewindProgress = {
  // The furthest slide reached, counted from 1
  slide: number
  total: number
  isCompleted: boolean
  // ISO 8601
  firstAt: string
  lastAt: string
}

type ProgressFile = {
  version: number
  // By edition (`2025`, `rolling`), then by user ID
  progress: Record<string, Record<string, RewindProgress>>
}

export type ProgressReport = {
  period: string
  slide: number
  total: number
}

export type UserProgress = RewindProgress & { userId: string }

const globalForProgress = globalThis as typeof globalThis & {
  rewindarrProgress?: { data: Promise<ProgressFile>; queue: Promise<void> }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// A report from a client: whole numbers in range, for an edition that can exist
export function parseReport(body: unknown): ProgressReport | null {
  if (!isPlainRecord(body)) {
    return null
  }

  const { period, slide, total } = body

  if (
    typeof period !== 'string' ||
    !PERIOD_KEY.test(period) ||
    !Number.isInteger(slide) ||
    !Number.isInteger(total)
  ) {
    return null
  }

  const slides = slide as number
  const count = total as number

  return count >= 1 && count <= MAX_SLIDES && slides >= 1 && slides <= count
    ? { period, slide: slides, total: count }
    : null
}

function isProgress(value: unknown): value is RewindProgress {
  return (
    isPlainRecord(value) &&
    Number.isInteger(value.slide) &&
    Number.isInteger(value.total) &&
    typeof value.isCompleted === 'boolean' &&
    typeof value.firstAt === 'string' &&
    typeof value.lastAt === 'string'
  )
}

async function readFile(): Promise<ProgressFile> {
  const empty: ProgressFile = { version: VERSION, progress: {} }

  try {
    const parsed: unknown = JSON.parse(
      await fs.readFile(REWIND_PROGRESS_PATH, 'utf-8'),
    )

    if (!isPlainRecord(parsed) || !isPlainRecord(parsed.progress)) {
      return empty
    }

    // What can't be read is left out, never thrown over
    const progress = Object.fromEntries(
      Object.entries(parsed.progress).map(([period, users]) => [
        period,
        isPlainRecord(users)
          ? Object.fromEntries(
              Object.entries(users).filter(([, v]) => isProgress(v)),
            )
          : {},
      ]),
    ) as ProgressFile['progress']

    return { version: VERSION, progress }
  } catch (error) {
    if (getErrorCode(error) !== 'ENOENT') {
      console.error('[PROGRESS] - Unable to read the reading progress!', error)
    }

    return empty
  }
}

function getState() {
  return (globalForProgress.rewindarrProgress ??= {
    data: readFile(),
    queue: Promise.resolve(),
  })
}

// Pure: the entry after a report. A slide never moves back, and the total
// follows the latest report, as stories can be left out or added.
export function applyReport(
  previous: RewindProgress | undefined,
  { slide, total }: Pick<ProgressReport, 'slide' | 'total'>,
  now: Date,
): RewindProgress {
  const furthest = Math.min(Math.max(previous?.slide ?? 0, slide), total)
  const at = now.toISOString()

  return {
    slide: furthest,
    total,
    // Once finished, it stays so, even if a later edition has more slides
    isCompleted: !!previous?.isCompleted || furthest >= total,
    firstAt: previous?.firstAt ?? at,
    lastAt: at,
  }
}

// Writes one at a time, so reports in a row don't overwrite one another
export async function recordProgress(
  userId: string,
  report: ProgressReport,
  now: Date = new Date(),
): Promise<void> {
  const state = getState()
  const run = state.queue.then(async () => {
    const file = await state.data
    const users = (file.progress[report.period] ??= {})

    users[userId] = applyReport(users[userId], report, now)

    await fs.mkdir(path.dirname(REWIND_PROGRESS_PATH), { recursive: true })
    await replaceFile(REWIND_PROGRESS_PATH, JSON.stringify(file))
  })

  // A failed write doesn't stop the next
  state.queue = run.catch((error) => {
    console.error('[PROGRESS] - Unable to save the reading progress!', error)
  })

  return run
}

// Every user's, the latest edition first, then by last visit
export async function readProgress(): Promise<
  { period: string; users: UserProgress[] }[]
> {
  const { progress } = await getState().data

  return Object.entries(progress)
    .map(([period, users]) => ({
      period,
      users: Object.entries(users)
        .map(([userId, entry]) => ({ userId, ...entry }))
        .sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
    }))
    .sort((a, b) => b.period.localeCompare(a.period))
}
