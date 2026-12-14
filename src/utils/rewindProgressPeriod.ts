import { RewindPeriod } from '@/types/rewind'

// Fork: what the reading progress is kept under: an edition's year, or one
// shared by the periods that run to now
export function getProgressPeriod(period: Pick<RewindPeriod, 'year'>): string {
  return period.year ? String(period.year) : 'rolling'
}
