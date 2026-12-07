
import { randomBytes } from 'node:crypto'

interface Handoff {
  cookies: string[]
  expiresAt: number
}

const handoffs = new Map<string, Handoff>()

const TTL = 60 * 1000

export function createHandoff(cookies: string[]) {
  const ticket = randomBytes(32).toString('hex')

  handoffs.set(ticket, {
    cookies,
    expiresAt: Date.now() + TTL
  })

  return ticket
}

export function consumeHandoff(ticket: string) {
  const handoff = handoffs.get(ticket)

  // Always delete the ticket after attempting consumption.
  handoffs.delete(ticket)

  if (!handoff || handoff.expiresAt < Date.now()) {
    return null
  }

  return handoff.cookies
}
