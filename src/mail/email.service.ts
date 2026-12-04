import { Injectable, Logger } from '@nestjs/common'
import sendgrid from '@sendgrid/mail'

import { AppConfigService } from '../config/app-config.service.js'

export interface Email {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Sends transactional email through SendGrid's v3 API. Without SENDGRID_API_KEY (development
 * only — the env schema requires it in production) emails are written to the log instead.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name)
  /** SendGrid's module-level client (its typings only describe that one); configured once here. */
  private readonly client: typeof sendgrid | null
  private readonly from: string

  constructor(config: AppConfigService) {
    this.from = config.get('MAIL_FROM')
    const apiKey = config.get('SENDGRID_API_KEY')
    if (apiKey) {
      this.client = sendgrid
      this.client.setApiKey(apiKey)
      this.client.setTimeout(10_000)
    } else {
      this.client = null
      this.logger.warn('SENDGRID_API_KEY is not set: emails are logged, not sent')
    }
  }

  /** Throws when SendGrid refuses the message; the error names SendGrid's reasons, never the key. */
  async send(email: Email): Promise<void> {
    if (!this.client) {
      this.logger.log(`[not sent] To: ${email.to} | Subject: ${email.subject}\n${email.text}`)
      return
    }
    try {
      await this.client.send({ from: this.from, ...email })
    } catch (error) {
      throw new Error(`SendGrid refused the email: ${describe(error)}`, { cause: error })
    }
  }
}

/** SendGrid's own error messages (e.g. "The from address does not match a verified Sender Identity"). */
function describe(error: unknown): string {
  const body = (error as { response?: { body?: { errors?: { message?: string }[] } } }).response
    ?.body
  const messages = body?.errors?.map((e) => e.message).filter(Boolean)
  if (messages?.length) return messages.join('; ')
  return error instanceof Error ? error.message : String(error)
}
