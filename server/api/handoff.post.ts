
import { timingSafeEqual } from 'node:crypto'
import { consumeHandoff } from '../utils/handoff-store'

export default defineEventHandler(async (event) => {
  // 1. Validate the private IIS proxy header.
  const config = useRuntimeConfig(event)

  const expected = String(config.handoffProxySecret || '')
  const received = getRequestHeader(
    event,
    'x-legacy-handoff-secret'
  ) || ''

  const expectedBuffer = Buffer.from(expected)
  const receivedBuffer = Buffer.from(received)

  if (
    !expected ||
    expectedBuffer.length !== receivedBuffer.length ||
    !timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden'
    })
  }

  // 2. Read the POST body.
  const rawBody = await readRawBody(event, 'utf8') || ''
  const params = new URLSearchParams(rawBody)

  const ticket = params.get('ticket')

  if (!ticket || !/^[a-f0-9]{64}$/i.test(ticket)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid handoff ticket'
    })
  }

  // 3. Consume the single-use ticket.
  const cookies = consumeHandoff(ticket)

  if (!cookies || cookies.length === 0) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Handoff expired or already used'
    })
  }

  // 4. Prevent caching.
  setResponseHeader(event, 'Cache-Control', 'no-store')
  setResponseHeader(event, 'Pragma', 'no-cache')
  setResponseHeader(event, 'Referrer-Policy', 'no-referrer')

  // 5. Return the original cookie headers.
  for (const cookie of cookies) {
    appendResponseHeader(event, 'Set-Cookie', cookie)
  }

  // 6. Redirect browser to the legacy homepage.
  return sendRedirect(event, '/', 303)
})
