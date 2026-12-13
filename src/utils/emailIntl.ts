import { createFormatter, createTranslator } from 'next-intl'
import { DEFAULT_LOCALE, LOCALES } from './constants'

// The emails go out without a request, often from the schedule, so their
// language is the one in the settings rather than the reader's browser's
export async function getEmailIntl(locale: string) {
  const emailLocale = LOCALES.includes(locale) ? locale : DEFAULT_LOCALE
  // Fork: with the fork's own messages, as in src/i18n/request.ts
  const [upstream, fork] = await Promise.all([
    import(`../../messages/${emailLocale}.json`),
    import(`../../messages/fork/${emailLocale}.json`),
  ])
  const messages = { ...upstream.default, ...fork.default }
  // The server's, which the schedule also keeps to
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

  return {
    locale: emailLocale,
    timeZone,
    t: createTranslator({ locale: emailLocale, messages }),
    format: createFormatter({ locale: emailLocale, timeZone }),
  }
}

export type EmailIntl = Awaited<ReturnType<typeof getEmailIntl>>
