// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  runtimeConfig: {
    handoffProxySecret: process.env.NUXT_HANDOFF_PROXY_SECRET || ''
  }
})
