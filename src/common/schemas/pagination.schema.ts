import { z } from 'zod'

/**
 * Cursor pagination, matching the web app's contract (loop/src/features/reels/api/schema.ts):
 *   request:  ?cursor=<opaque>&limit=<n>
 *   response: { items: T[], nextCursor: string | null }
 * Use cursors, never OFFSET.
 */
export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export type CursorQuery = z.infer<typeof cursorQuerySchema>

export type CursorPage<T> = {
  items: T[]
  nextCursor: string | null
}
