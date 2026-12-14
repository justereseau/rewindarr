'use server'

import { denySettingsAccess } from '@/lib/access'
import {
  GeneralSettings,
  ItemStatistics,
  SettingsFormInitialState,
  TitleLink,
} from '@/types/settings'
import {
  EXTERNAL_LINKS,
  GOOGLE_ANALYTICS_ID_PATTERN,
  ITEM_STATISTICS,
  SERVER_LINKS,
} from '@/utils/constants'
import getSettings from '@/utils/getSettings'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import updateSettings from '../../_actions/updateSettings'

export default async function saveGeneralSettings(
  prevState: SettingsFormInitialState<GeneralSettings>,
  formData: FormData,
) {
  const denied = await denySettingsAccess(prevState, 'general')

  if (denied) {
    return denied
  }

  const t = await getTranslations('Settings.General')
  const schema = z.object({
    serverName: z.string(),
    activeLibraries: z.array(z.string()),
    excludedUsers: z.array(z.string()),
    isPostersTmdbOnly: z.boolean(),
    activeExternalLinks: z.array(z.enum([...SERVER_LINKS, ...EXTERNAL_LINKS])),
    activeItemStatistics: z.array(z.enum(ITEM_STATISTICS)),
    minPlayPercent: z.custom<number>(
      (value) =>
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 100,
      { message: t('minPlayPercentError') },
    ),
    googleAnalyticsId: z
      .string()
      .regex(GOOGLE_ANALYTICS_ID_PATTERN)
      .or(z.literal('')),
    isOutsideAccess: z.boolean(),
    isPlexAutoLoginActive: z.boolean(),
    isAnonymized: z.boolean(),
    // Fork: a header name
    clientIpHeader: z.string().regex(/^[A-Za-z0-9-]*$/),
    complete: z.boolean(),
  })
  const minPlayPercent = formData.get('minPlayPercent')
  const data = {
    serverName: formData.get('serverName') as string,
    activeLibraries: formData.getAll('activeLibraries') as string[],
    excludedUsers: formData.getAll('excludedUsers') as string[],
    isPostersTmdbOnly: formData.get('isPostersTmdbOnly') === 'on',
    activeExternalLinks: formData.getAll('activeExternalLinks') as TitleLink[],
    activeItemStatistics: formData.getAll(
      'activeItemStatistics',
    ) as ItemStatistics,
    // An empty field fails instead of saving 0
    minPlayPercent: minPlayPercent ? Number(minPlayPercent) : NaN,
    googleAnalyticsId: (
      (formData.get('googleAnalyticsId') as string) ?? ''
    ).trim(),
    isOutsideAccess: formData.get('isOutsideAccess') === 'on',
    isPlexAutoLoginActive: formData.get('isPlexAutoLoginActive') === 'on',
    isAnonymized: formData.get('isAnonymized') === 'on',
    // Fork: kept as saved while the form doesn't send it
    clientIpHeader: formData.has('clientIpHeader')
      ? String(formData.get('clientIpHeader')).trim()
      : getSettings().general.clientIpHeader,
    complete: true,
  }

  return await updateSettings(schema, data, 'general')
}
