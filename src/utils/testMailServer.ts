// Fork: a test mail server, such as mailcatcher, that the emails go to while
// its switch is on. Its runs have their own state files, so a test never
// counts as an edition or a newsletter that went out.

import { EmailSettings } from '@/types/settings'
import { MailServer } from './mailer'

// What the test server falls back to, as mailcatcher takes any sender
const TEST_FROM_ADDRESS = 'test@rewindarr.local'

export function isTestServerOn(email: EmailSettings): boolean {
  return email.isTestServerActive && !!email.testServerHost
}

// The server emails go through: the test one, in the clear and without a
// login, while it's on, or else the real one
export function getActiveMailServer(email: EmailSettings): MailServer {
  if (!isTestServerOn(email)) {
    return email
  }

  return {
    smtpHost: email.testServerHost,
    smtpPort: email.testServerPort,
    smtpSecurity: 'none',
    smtpUser: '',
    smtpPassword: '',
    fromAddress: email.fromAddress || TEST_FROM_ADDRESS,
    fromName: email.fromName,
  }
}

// `config/newsletter.json` becomes `config/newsletter.test.json` in test mode
export function getStatePath(path: string, email: EmailSettings): string {
  return isTestServerOn(email) ? path.replace(/\.json$/, '.test.json') : path
}
