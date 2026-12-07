
<script setup lang="ts">
import { ref } from 'vue'

const username = ref('')
const password = ref('')
const twoFactorCode = ref('')
const challengeId = ref('')

const loading = ref(false)
const error = ref('')

async function login() {
  loading.value = true
  error.value = ''

  try {
    // Authenticate through Nuxt.
    const result = await $fetch<{
      success: boolean
      redirectTo: string
      ticket: string
    }>('/api/login', {
      method: 'POST',
      body: {
        username: username.value,
        password: password.value,
        code: twoFactorCode.value,
        challengeId: challengeId.value
      }
    })

    if (!result.success) {
      throw new Error('Authentication failed')
    }

    // Create a native browser POST to the legacy hostname.
    const form = document.createElement('form')

    form.method = 'POST'
    form.action = result.redirectTo

    const input = document.createElement('input')

    input.type = 'hidden'
    input.name = 'ticket'
    input.value = result.ticket

    form.appendChild(input)
    document.body.appendChild(form)

    form.submit()

  } catch (err: any) {
    error.value =
      err.data?.statusMessage ||
      err.message ||
      'Login failed'

    loading.value = false
  }
}
</script>

<template>
  <main class="login-container">
    <h1>Sign in</h1>

    <form @submit.prevent="login">
      <label>Username</label>

      <input
        v-model="username"
        type="text"
        autocomplete="username"
        required
      />

      <label>Password</label>

      <input
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
      />

      <label>Two-factor authentication code</label>

      <input
        v-model="twoFactorCode"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        required
      />

      <button type="submit" :disabled="loading">
        {{ loading ? 'Authenticating...' : 'Login' }}
      </button>

      <p v-if="error" class="error">
        {{ error }}
      </p>
    </form>
  </main>
</template>

<style scoped>
.login-container {
  max-width: 400px;
  margin: 80px auto;
  padding: 24px;
}

label {
  display: block;
  margin-top: 16px;
  margin-bottom: 6px;
}

input {
  width: 100%;
  padding: 12px;
  box-sizing: border-box;
}

button {
  width: 100%;
  padding: 12px;
  margin-top: 24px;
  cursor: pointer;
}

.error {
  color: red;
  margin-top: 16px;
}
</style>
