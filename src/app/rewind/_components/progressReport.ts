// Fork: when the reading progress is sent to the server

// A pause after the last tap, so flicking through slides sends one report
export const PROGRESS_DEBOUNCE_MS = 1500

// Reports only a slide further than the last one sent, and only once the
// stories are all in, as the total isn't known before
export function shouldReport(
  sent: number,
  furthest: number,
  isReady: boolean,
): boolean {
  return isReady && furthest > sent
}

// The last slide goes at once: that is the Rewind being finished
export function getReportDelay(furthest: number, total: number): number {
  return furthest >= total ? 0 : PROGRESS_DEBOUNCE_MS
}
