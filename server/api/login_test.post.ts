export default defineEventHandler(async (event) => {
  const { username, password } = await readBody(event)
  const base = 'https://internal-apm.vvais.lv'
  const url = `${base}/Logon.aspx?ReturnUrl=%2f`

  const page = await $fetch.raw<string>(url, { responseType: 'text' })
  const html = page._data ?? ''
  const field = (name: string) =>
    html.match(new RegExp(`name="${name}"[^>]*value="([^"]*)"`))?.[1] ?? ''

  const res = await $fetch.raw(url, {
    method: 'POST',
    headers: { cookie: page.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') },
    body: new URLSearchParams({
      __LASTFOCUS: '',
      __EVENTTARGET: '',
      __EVENTARGUMENT: '',
      __VIEWSTATE: field('__VIEWSTATE'),
      __VIEWSTATEGENERATOR: field('__VIEWSTATEGENERATOR'),
      __EVENTVALIDATION: field('__EVENTVALIDATION'),
      uxUsername: username,
      uxPassword: password,
      uxRegistration: 'PIESLĒGTIES',
    }),
    redirect: 'manual',
    ignoreResponseError: true,
  })

  const cookies = res.headers.getSetCookie()
  if (res.status !== 302 || !cookies.length) {
    throw createError({ statusCode: 401, statusMessage: 'Nepareizi ievadīti dati' })
  }

  // Widen the cookie's domain so it's valid for both 
  for (const c of cookies) {
    appendResponseHeader(event, 'set-cookie',
      c.replace(/;\s*Domain=[^;]+/i, '') + '; Domain=.arhivi.gov.lv')
  }
  return { redirectTo: res.headers.get('location') || `${base}/` }
})