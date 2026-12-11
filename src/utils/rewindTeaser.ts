// Fork only: the Rewind email's tiles with the reader's own values. The
// personality is worked out from the same signals as the Rewind's, without
// the lookups and translations only its stories need, so it also runs from
// the schedule.
import { RewindPeriod } from '@/types/rewind'
import { Settings } from '@/types/settings'
import { Library, MediaStats } from '@/types/statsSource'
import { maxBy } from 'lodash'
import { EmailIntl } from './emailIntl'
import { secondsToTime } from './formatting'
import {
  getPlaybackHabits,
  getTopMediaItems,
  getUserTotalDuration,
} from './getRewind'
import { getBiggestBinge, getLongestStreak } from './rewindMoments'
import {
  PersonalitySignals,
  getPersonality,
  getPlaySignals,
} from './rewindPersonality'
import { getHistoryStatus, getStatsSource } from './statsSource'
import { toDateKey } from './timeZone'
import { getComfortWatch, getDiscoveries, getTimeTravel } from './titleMoments'

export type TeaserKey = 'watchTime' | 'topShow' | 'personality'

// A key without a value has nothing to show
export type TeaserValues = Partial<Record<TeaserKey, string>>

// Null when they can't be read, so the email still goes, with question marks
export async function getRewindTeaserValues(
  settings: Settings,
  intl: EmailIntl,
  userId: string,
  libraries: Library[],
  period: RewindPeriod,
  stats: MediaStats,
): Promise<TeaserValues | null> {
  try {
    const source = getStatsSource(settings)
    const { since, until } = period
    const { timeZone } = intl
    const minPercent = settings.general.minPlayPercent
    const [duration, top, habits, plays, history] = await Promise.all([
      getUserTotalDuration(userId, libraries, period),
      getTopMediaItems(userId, libraries, period),
      getPlaybackHabits(userId, libraries, period, timeZone),
      source.getHistoryPlays({ since, until, userId, libraries }),
      getHistoryStatus(),
    ])
    // As in the Rewind, the discoveries wait for the whole history
    const allPlays = history.isComplete
      ? await source.getHistoryPlays({
          since: new Date(0).toISOString(),
          until,
          userId,
          libraries,
        })
      : null
    const asOf = Math.min(Date.now(), until ? Date.parse(until) : Infinity)
    const year =
      period.year ??
      Number(toDateKey(Math.min(Date.now(), asOf - 1), timeZone).slice(0, 4))
    const comfort = getComfortWatch(plays, minPercent)
    const timeTravel = getTimeTravel(plays, minPercent)
    const discoveries = allPlays && getDiscoveries(plays, allPlays, minPercent)
    const binge = getBiggestBinge(plays, minPercent, timeZone)
    const topTitle = maxBy(
      [top.shows[0], top.movies[0], top.audio[0]].filter((item) => !!item),
      'total_duration',
    )
    const signals: PersonalitySignals = {
      durations: {
        shows: stats.shows.duration,
        movies: stats.movies.duration,
        audio: stats.audio.duration,
      },
      counts: {
        shows: stats.shows.count,
        movies: stats.movies.count,
        audio: stats.audio.count,
      },
      hourly: habits.hourly,
      daily: habits.daily,
      binge: binge && { episodes: binge.episodes, title: binge.title },
      streak: getLongestStreak(plays, minPercent, timeZone)?.days ?? null,
      ...getPlaySignals(plays, minPercent, asOf),
      discoveries: discoveries && {
        shows: discoveries.shows,
        artists: discoveries.artists,
      },
      timeTravel: timeTravel && {
        decade: timeTravel.decade,
        share: timeTravel.share,
        oldest: {
          year: timeTravel.oldest.year,
          title: timeTravel.oldest.play.title,
        },
      },
      comfortWatch: comfort && {
        title: comfort.play.title,
        show: comfort.isEpisode ? comfort.play.showTitle : null,
        watches: comfort.watches,
      },
      topTitle: topTitle
        ? { title: topTitle.title, duration: topTitle.total_duration }
        : null,
    }
    const personality = getPersonality(signals, year)

    return {
      watchTime: duration ? secondsToTime(duration, intl.t) : undefined,
      topShow: top.shows[0]?.title,
      personality: personality
        ? intl.t(`Rewind.Personality.types.${personality.type}.name`)
        : undefined,
    }
  } catch (error) {
    console.error("[EMAIL] - Unable to read the Rewind's teaser!", error)

    return null
  }
}
