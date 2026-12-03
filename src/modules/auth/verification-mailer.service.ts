import { Injectable, Logger } from '@nestjs/common'

import { AppConfigService } from '../../config/app-config.service.js'

/**
 * Delivers email OTP codes. No mail transport is wired yet (`@nestjs/mail` is the intended one):
 * in development the code is written to the log so sign-up can be completed locally; elsewhere
 * nothing is sent and a warning is logged.
 */
@Injectable()
export class VerificationMailer {
  private readonly logger = new Logger(VerificationMailer.name)

  constructor(private readonly config: AppConfigService) {}

  async sendCode(user: { id: string; email: string }, code: string): Promise<void> {
    if (this.config.get('NODE_ENV') === 'development') {
      // Development only: there is no inbox to read the code from.
      this.logger.log(`Verification code for user ${user.id}: ${code}`)
      return
    }
    this.logger.warn(`No mail transport configured: verification code for user ${user.id} not sent`)
  }
}
