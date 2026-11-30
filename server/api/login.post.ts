
import axios from 'axios'
import * as cheerio from 'cheerio'
import { wrapper } from 'axios-cookiejar-support'
import { CookieJar } from 'tough-cookie'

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

  const LEGACY_URL = 'https://internal-apm.vvais.lv'
  const LOGIN_URL = `${LEGACY_URL}/Logon.aspx?ReturnUrl=%2f`

  const jar = new CookieJar()

  const client = wrapper(
    axios.create({
      jar,
      withCredentials: true,
      maxRedirects: 0,
      timeout: 15000,
      validateStatus: status =>
        status >= 200 && status < 400
    })
  )

  try {
    // 1. Retrieve the login page
    const loginPage = await client.get(LOGIN_URL)

    const $ = cheerio.load(loginPage.data)

    // 2. Extract ASP.NET WebForms fields
    const formData = new URLSearchParams()

    $('input[type="hidden"]').each((_, element) => {
      const name = $(element).attr('name')
      const value = $(element).attr('value') || ''

      if (name) {
        formData.append(name, value)
      }
    })

    // 3. Add credentials
    formData.append('uxUsername', username.trim())
    formData.append('uxPassword', password)
    formData.append('uxRegistration', 'PIESLĒGTIES')

    // 4. Submit login request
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

    // 5. Inspect the response
    const cookies = await jar.getCookies(LEGACY_URL)

    const authCookie = cookies.find(
      cookie => cookie.key === '.ASPXFORMSAUTH'
    )

    const sessionCookie = cookies.find(
      cookie => cookie.key === 'ASP.NET_SessionId'
    )

    if (
      response.status !== 302 ||
      !authCookie ||
      !authCookie.value ||
      !sessionCookie ||
      !sessionCookie.value
    ) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Legacy authentication failed'
      })
    }

    // Authentication was performed server-side.
    // The browser still needs its own legacy-domain
    // authentication cookies before it can navigate there.

    return {
      success: true,
      message: 'Legacy authentication succeeded',
      redirect: LEGACY_URL + '/'
    }

  } catch (error: any) {
    console.error(
      'Legacy authentication error:',
      error.response?.status || error.message
    )

    throw createError({
      statusCode: 401,
      statusMessage: 'Unable to authenticate with legacy system'
    })
  }
})
