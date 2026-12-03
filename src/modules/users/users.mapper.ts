import type { AuthUser } from './user.types.js'

/** "Aarav Shah" → "AS", "aarav" → "AA". Same rule as the web app's `initialsOf`. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase()
}

export interface MeResponse {
  id: string
  name: string
  username: string
  email: string
  initials: string
  color: string
}

export function toMe(user: AuthUser): MeResponse {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    initials: initialsOf(user.name),
    color: user.color,
  }
}
