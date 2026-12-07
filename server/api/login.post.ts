
import axios from 'axios'
import * as cheerio from 'cheerio'
import { wrapper } from 'axios-cookiejar-support'
import { CookieJar } from 'tough-cookie'
import { createHandoff } from '../utils/handoff-store'

const LEGACY_URL = 'https://internal-apm.vvais.lv'
const LOGIN_URL = `${LEGACY_URL}/Logon.aspx?ReturnUrl=%2f`

// IMPORTANT:
// Connect this to your real server-side 2FA verification.
// Never trust a "verified: true" value supplied by the browser.
async function verifySecondFactor(body: any): Promise<boolean> {
  // Replace this with your actual 2FA provider integration.
  // Fail closed until implemented.
  return false
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const username = body?.username
  const password = body?.password

  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Username and password are required'
    })
  }

  // 1. Verify 2FA first.
  if (!(await verifySecondFactor(body))) {
    throw createError({
      statusCode: 401,
      statusMessage: '2FA verification failed'
    })
  }

  // 2. Create a cookie jar.
  const jar = new CookieJar()

  const client = wrapper(
    axios.create({
      jar,
      withCredentials: true,
      timeout: 15000,
      maxRedirects: 0,
      validateStatus: status => status >= 200 && status < 400
    })
  )

  try {
    // 3. GET the original ASP.NET login page.
    const page = await client.get(LOGIN_URL)

    const $ = cheerio.load(page.data)
    const formData = new URLSearchParams()

    // 4. Extract all hidden WebForms fields.
    $('input[type="hidden"]').each((_, element) => {
      const name = $(element).attr('name')
      const value = $(element).attr('value') ?? ''

      if (name) {
        formData.set(name, value)
      }
    })

    // Check that the required ASP.NET fields exist.
    if (
      !formData.has('__VIEWSTATE') ||
      !formData.has('__EVENTVALIDATION')
    ) {
      throw new Error('ASP.NET hidden fields were not found')
    }

    // 5. Add credentials.
    formData.set('uxUsername', username.trim())
    formData.set('uxPassword', password)
    formData.set('uxRegistration', 'PIESLĒGTIES')

    // 6. Submit the legacy login form.
    const response = await client.post(
      LOGIN_URL,
      formData.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Origin': LEGACY_URL,
          'Referer': LOGIN_URL
        }
      }
    )

    if (
      response.status !== 302 ||
      !response.headers.location
    ) {
      throw new Error('Legacy login was unsuccessful')
    }

    // 7. Test the resulting session against the homepage.
    const homepage = await client.get(`${LEGACY_URL}/`, {
      maxRedirects: 0
    })

    const homepageHtml = String(homepage.data)

    if (
      homepage.status !== 200 ||
      /Logon\.aspx/i.test(homepage.headers.location || '') ||
      /name=["']uxPassword["']/i.test(homepageHtml)
    ) {
      throw new Error('Legacy session verification failed')
    }

    // 8. Retrieve cookies for the legacy hostname.
    const cookies = await jar.getSetCookieStrings(LEGACY_URL)

    if (!cookies || cookies.length === 0) {
      throw createError({
        statusCode: 502,
        statusMessage: 'Legacy application did not return authentication cookies'
      })
    }

    const hasCookie = (name: string) =>
      cookies.some(cookie =>
        new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=`).test(cookie)
      )

    if (
      !hasCookie('.ASPXFORMSAUTH') ||
      !hasCookie('ASP.NET_SessionId') ||
      !hasCookie('cookiesession1')
    ) {
      throw new Error('Required authentication cookies are missing')
    }

    // 9. Create a single-use handoff ticket.
    const ticket = createHandoff(cookies)

    setResponseHeader(event, 'Cache-Control', 'no-store')

    return {
      success: true,
      redirectTo: `${LEGACY_URL}/_2fa/handoff`,
      ticket
    }

  } catch (error: any) {
    // Never log passwords, authentication cookies or raw responses.
    console.error('Legacy authentication failed:', error.message)

    throw createError({
      statusCode: 401,
      statusMessage: 'Nepareizi ievadīti dati'
    })
  }
})
