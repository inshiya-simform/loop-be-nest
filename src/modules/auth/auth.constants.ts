/** How long an email verification code stays valid. */
export const CODE_TTL_MINUTES = 10
export const CODE_TTL_MS = CODE_TTL_MINUTES * 60 * 1000
/** Wrong guesses allowed per code before a new one must be requested. */
export const MAX_CODE_ATTEMPTS = 5
