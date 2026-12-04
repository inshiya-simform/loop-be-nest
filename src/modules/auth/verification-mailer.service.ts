import { Injectable, Logger } from '@nestjs/common'

import { EmailService } from '../../mail/email.service.js'
import { CODE_TTL_MINUTES } from './auth.constants.js'

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )

/** Emails the 6-digit sign-up code. */
@Injectable()
export class VerificationMailer {
  private readonly logger = new Logger(VerificationMailer.name)

  constructor(private readonly email: EmailService) {}

  /**
   * Never throws: the account and code are already saved, and the user can ask for a new code
   * (`POST /auth/resend`) if delivery failed. Failures are logged without the code.
   */
  async sendCode(user: { id: string; email: string; name?: string }, code: string): Promise<void> {
    const greeting = user.name ? `Hi ${escapeHtml(user.name)},` : 'Hi,'
    try {
      await this.email.send({
        to: user.email,
        subject: `${code} is your Loop verification code`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #1a1a1a">
            <h1 style="font-size: 20px">Verify your email</h1>
            <p>${greeting} enter this code in Loop to finish signing up:</p>
            <p style="font-size: 32px; font-weight: 700; letter-spacing: 8px; margin: 24px 0">${code}</p>
            <p style="color: #666; font-size: 14px">
              The code expires in ${CODE_TTL_MINUTES} minutes. If you didn't sign up for Loop, ignore this email.
            </p>
          </div>`,
        text: `Your Loop verification code is ${code}. It expires in ${CODE_TTL_MINUTES} minutes. If you didn't sign up for Loop, ignore this email.`,
      })
      this.logger.log(`Verification email sent to user ${user.id}`)
    } catch (error) {
      this.logger.error(
        `Verification email to user ${user.id} failed: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }
}
