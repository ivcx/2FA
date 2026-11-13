<script setup lang="ts">
const username = ref('')
const password = ref('')
const error = ref('')

async function login() {
  error.value = ''
  try {
    const { redirectTo } = await $fetch('/api/login', {
      method: 'POST',
      body: { username: username.value, password: password.value },
    })
    window.location.href = redirectTo
  } catch {
    error.value = 'Nederīgs lietotājvārds vai parole'
  }
}
</script>

<template>
  <form @submit.prevent="login">
    <input v-model="username" placeholder="Lietotāja vārds" autocomplete="username" required />
    <input v-model="password" type="password" placeholder="Parole" autocomplete="current-password" required />
    <button type="submit">PIESLĒGTIES</button>
    <p v-if="error">{{ error }}</p>
  </form>
</template>

<style scoped>
.login-wrap {
  display: flex;
  justify-content: center;
  padding-top: 3rem;
}

.login-card {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2rem;
  background: #fff;
  border: 1px solid #d9e2ec;
  border-radius: 8px;
}

h1 {
  margin: 0;
  font-size: 1.4rem;
  color: #243b53;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.9rem;
  color: #486581;
}

input {
  padding: 0.6rem 0.75rem;
  border: 1px solid #bcccdc;
  border-radius: 6px;
  font-size: 1rem;
}

input:focus {
  outline: none;
  border-color: #627d98;
}

button {
  padding: 0.65rem;
  border: none;
  border-radius: 6px;
  background: #627d98;
  color: #fff;
  font-size: 1rem;
  cursor: pointer;
}

button:hover {
  background: #486581;
}

.error {
  margin: 0;
  padding: 0.5rem 0.75rem;
  background: #ffe3e3;
  color: #a61b1b;
  border-radius: 6px;
  font-size: 0.9rem;
}
</style>