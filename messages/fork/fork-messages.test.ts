// Fork: the fork's own messages, kept apart from upstream's files so syncs
// don't conflict, have the same keys in every language
import { LOCALES } from '@/utils/constants'
import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

type Messages = { [key: string]: string | Messages }

function keys(messages: Messages, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const id = prefix ? `${prefix}.${key}` : key

    return typeof value === 'string' ? [id] : keys(value, id)
  })
}

function load(locale: string): Messages {
  return JSON.parse(
    fs.readFileSync(path.join(import.meta.dirname, `${locale}.json`), 'utf-8'),
  )
}

describe('fork messages', () => {
  const reference = keys(load('en-GB')).sort()

  it.each(LOCALES)('%s has every key, under Fork only', (locale) => {
    const messages = load(locale)

    expect(Object.keys(messages)).toEqual(['Fork'])
    expect(keys(messages).sort()).toEqual(reference)
  })
})
