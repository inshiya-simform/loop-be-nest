import type { EmailService } from '../../mail/email.service.js'
import { VerificationMailer } from './verification-mailer.service.js'

describe('VerificationMailer', () => {
  const user = { id: 'u1', email: 'aarav@example.com', name: 'Aarav <b>' }

  it('emails the code to the user, escaping their name in the HTML', async () => {
    const send = vi.fn().mockResolvedValue(undefined)
    await new VerificationMailer({ send } as unknown as EmailService).sendCode(user, '482913')

    const message = send.mock.calls[0]![0]
    expect(message.to).toBe('aarav@example.com')
    expect(message.subject).toContain('482913')
    expect(message.text).toContain('482913')
    expect(message.html).toContain('Aarav &lt;b&gt;')
  })

  it('does not throw when delivery fails, so sign-up still succeeds and resend can retry', async () => {
    const send = vi.fn().mockRejectedValue(new Error('SendGrid refused the email'))
    await expect(
      new VerificationMailer({ send } as unknown as EmailService).sendCode(user, '482913'),
    ).resolves.toBeUndefined()
  })
})
