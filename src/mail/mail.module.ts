import { Global, Module } from '@nestjs/common'

import { EmailService } from './email.service.js'

/** Outgoing email (SendGrid). Global: inject `EmailService` anywhere. */
@Global()
@Module({
  providers: [EmailService],
  exports: [EmailService],
})
export class MailModule {}
