import { DEFAULT_LOCALE } from '@/utils/constants'
import { getRequestConfig } from 'next-intl/server'
import { getUserLocale } from './locale'

export default getRequestConfig(async () => {
  const locale = (await getUserLocale()) || DEFAULT_LOCALE
  // Fork: the fork's own messages come from their own files, apart from
  // upstream's, so syncs don't conflict
  const [messages, forkMessages] = await Promise.all([
    import(`../../messages/${locale}.json`),
    import(`../../messages/fork/${locale}.json`),
  ])

  return {
    locale,
    messages: { ...messages.default, ...forkMessages.default },
  }
})
