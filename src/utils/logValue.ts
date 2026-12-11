// Fork: a value from outside (a title, a TMDB path) as it goes in a log line.
// Line breaks would let it fake log lines of its own, so they become spaces,
// and it's passed as an argument to a fixed format string, never as the
// format string itself, so a `%s` in it is printed as is.
export function toLogValue(value: unknown): string {
  return String(value).replace(/[\r\n]+/g, ' ')
}
