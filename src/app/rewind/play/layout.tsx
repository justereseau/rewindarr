import CardWrapper from '@/app/_components/CardWrapper'
import PlayerControls from '@/app/rewind/_components/PlayerControls'
import { authOptions } from '@/lib/auth'
import getSettings from '@/utils/getSettings'
import { getViewer, isRewindOnly } from '@/utils/helpers'
import { HomeIcon } from '@heroicons/react/24/outline'
import { getServerSession } from 'next-auth'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { ReactNode } from 'react'

type Props = {
  children: ReactNode
}

// The stories alone, filling the window,
// for a link that opens straight into the viewer's Rewind.
// The parent layout has already checked the viewer can see Rewind,
// and the proxy sends a logged-out visitor to log in first.
export default async function RewindPlayLayout({ children }: Props) {
  const session = await getServerSession(authOptions)
  const t = await getTranslations('Rewind')
  // When Rewind is the home page, home is the Rewind page with its pickers
  const homeHref = isRewindOnly(getSettings(), getViewer(session))
    ? '/rewind'
    : '/'

  return (
    <CardWrapper className='rewind-player rewind-player-page'>
      <h1 className='sr-only'>{t('title')}</h1>
      {/* The way home sits in the stories' bottom bar, so it takes none of
          the height the tallest stories need */}
      <PlayerControls
        controls={
          <Link
            href={homeHref}
            className='icon-button'
            aria-label={t('Goodbye.backToHome')}
            title={t('Goodbye.backToHome')}
          >
            <HomeIcon className='size-5' />
          </Link>
        }
      >
        {children}
      </PlayerControls>
    </CardWrapper>
  )
}
