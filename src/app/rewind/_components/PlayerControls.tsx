'use client'

import { createContext, ReactNode } from 'react'

// Fork only: controls a page adds to the stories' bottom bar, such as the
// player page's way home. Kept apart from Stories so syncs with upstream stay
// simple: Stories only reads this.
export const PlayerControlsContext = createContext<ReactNode>(null)

type Props = {
  controls: ReactNode
  children: ReactNode
}

export default function PlayerControls({ controls, children }: Props) {
  return (
    <PlayerControlsContext value={controls}>{children}</PlayerControlsContext>
  )
}
