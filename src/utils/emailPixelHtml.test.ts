// Fork
import { describe, expect, it } from 'vitest'
import { renderEmail } from './emailHtml'

const DOCUMENT = {
  locale: 'en-GB',
  subject: 'Subject',
  preheader: 'Preheader',
  serverName: 'Server',
  logoUrl: null,
  panels: [[{ type: 'title' as const, text: 'Hello' }]],
}

describe('renderEmail tracking pixel', () => {
  it('ends the page with a 1x1 picture when it has an address', () => {
    const { html, text } = renderEmail({
      ...DOCUMENT,
      trackingPixelUrl:
        'https://rewind.example.com/api/email/open?userId=1&key=k',
    })

    expect(html).toMatch(
      /<img[^>]*src="https:\/\/rewind\.example\.com\/api\/email\/open\?userId=1&amp;key=k"/,
    )
    expect(html).toMatch(/<img[^>]*width="1"[^>]*height="1"/)
    expect(text).not.toContain('api/email/open')
  })

  it('has none without an address, or with one that is not a web address', () => {
    expect(renderEmail(DOCUMENT).html).not.toContain('/api/email/open')
    expect(
      renderEmail({ ...DOCUMENT, trackingPixelUrl: 'javascript:alert(1)' })
        .html,
    ).not.toContain('javascript:')
  })
})
