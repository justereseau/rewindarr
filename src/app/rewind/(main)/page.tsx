import RewindContent from '@/app/rewind/_components/RewindContent'
import Loading from '@/app/rewind/_components/RewindLoading'
import { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Rewind')

  return {
    title: t('title'),
  }
}

type Props = {
  searchParams: Promise<{
    userId?: string
    // Signs a shared link to the user's Rewind
    key?: string
    // A calendar year's edition, the latest without one
    year?: string
  }>
}

export default async function RewindPage({ searchParams }: Props) {
  const { userId, key, year } = await searchParams

  return (
    <Suspense fallback={<Loading />} key={`${userId}|${key}|${year}`}>
      <RewindContent userId={userId} shareKey={key} year={year} />
    </Suspense>
  )
}
