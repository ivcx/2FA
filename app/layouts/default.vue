
<template>
  <div class="app">
    <!-- Top navigation -->
    <header class="topbar">
      <NuxtLink to="/" class="brand">
        <span>Raidi</span>
      </NuxtLink>

      <nav class="navigation">
        <NuxtLink to="/">Home</NuxtLink>
        <NuxtLink to="/projects">Projects</NuxtLink>
        <NuxtLink to="/about">About</NuxtLink>
      </nav>

      <button class="profile">
        <span>IK</span>
      </button>
    </header>

    <!-- Main content -->
    <main class="content">
      <slot />
    </main>
  </div>
</template>

<style>
:root {
  font-family: Inter, sans-serif;
  color: #172033;
  background: #f8fafc;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

.app {
  min-height: 100vh;
  background: #f8fafc;
}

/* Top bar */
.topbar {
  height: 72px;
  padding: 0 7%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  border-bottom: 1px solid #edf0f5;
  position: sticky;
  top: 0;
  z-index: 100;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #172033;
  text-decoration: none;
  font-size: 21px;
  font-weight: 700;
}

.brand-icon {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  color: white;
  background: #3b82f6;
}

.navigation {
  display: flex;
  align-items: center;
  gap: 32px;
}

.navigation a {
  color: #64748b;
  text-decoration: none;
  font-size: 14px;
  transition: color 0.2s;
}

.navigation a:hover,
.navigation a.router-link-active {
  color: #2563eb;
}

.profile {
  border: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #eff6ff;
  color: #2563eb;
  font-weight: 600;
  cursor: pointer;
}

/* Page content */
.content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 48px 24px;
}

@media (max-width: 600px) {
  .topbar {
    height: 64px;
    padding: 0 18px;
  }

  .navigation {
    gap: 12px;
  }

  .navigation a {
    font-size: 12px;
  }

  .content {
    padding: 28px 18px;
  }
}
</style>
