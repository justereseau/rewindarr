// Fork: whether a request for a page is a reader opening it, rather than the
// app loading it ahead of time or its data

type Request = {
  method: string
  headers: Pick<Headers, 'get'>
  searchParams: Pick<URLSearchParams, 'has'>
}

export function isPageOpen({
  method,
  headers,
  searchParams,
}: Request): boolean {
  return (
    method === 'GET' &&
    // The router's data requests and prefetches
    !headers.get('rsc') &&
    !headers.get('next-router-prefetch') &&
    !searchParams.has('_rsc') &&
    !/prefetch/i.test(headers.get('purpose') ?? '') &&
    !/prefetch/i.test(headers.get('sec-purpose') ?? '')
  )
}
