// Fork: whether a URL is an image TMDB serves itself, which pages and emails
// load directly rather than through the image proxy. The host must be exactly
// TMDB's: a prefix check would also take https://image.tmdb.org.example.com.
const TMDB_IMAGE_HOST = 'image.tmdb.org'

export function isTmdbImageUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)

    return protocol === 'https:' && hostname === TMDB_IMAGE_HOST
  } catch {
    return false
  }
}
