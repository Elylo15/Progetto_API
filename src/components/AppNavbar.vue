<script setup>
import { computed } from 'vue'
import { useFinancesStore } from '@/stores/finances'
import { useThemeStore } from '@/stores/theme'
import { formatYM, shiftYM } from '@/utils/formatters'

const store = useFinancesStore()
const theme = useThemeStore()

const label = computed(() => formatYM(store.currentMonth))

const navLinks = [
  { to: '/',             label: 'Dashboard' },
  { to: '/spese',        label: 'Spese' },
  { to: '/budget',       label: 'Budget' },
  { to: '/impostazioni', label: 'Impostazioni' },
]
</script>

<template>
  <nav class="navbar">
    <!-- Logo -->
    <div class="navbar__logo">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
        <path d="M12 6v6l4 2"/>
      </svg>
      <span class="navbar__logo-text">Portale Spese</span>
    </div>

    <!-- Nav links -->
    <div class="navbar__links">
      <RouterLink
        v-for="link in navLinks"
        :key="link.to"
        :to="link.to"
        class="nav-link"
        active-class="nav-link--active"
        exact-active-class="nav-link--active"
      >
        {{ link.label }}
      </RouterLink>
    </div>

    <!-- Month navigator -->
    <div class="month-nav">
      <button class="month-nav__btn" @click="store.setCurrentMonth(shiftYM(store.currentMonth, -1))" title="Mese precedente">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M15 18l-6-6 6-6"/>
        </svg>
      </button>
      <span class="month-nav__label">{{ label }}</span>
      <button class="month-nav__btn" @click="store.setCurrentMonth(shiftYM(store.currentMonth, 1))" title="Mese successivo">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </button>
    </div>

    <!-- Blur toggle -->
    <button
      class="theme-toggle"
      :class="{ 'blur-active': theme.blurred }"
      @click="theme.toggleBlur"
      :title="theme.blurred ? 'Mostra dati' : 'Nascondi dati'"
    >
      <!-- Eye-off (blurred) -->
      <svg v-if="theme.blurred" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </svg>
      <!-- Eye (not blurred) -->
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    </button>

    <!-- Theme toggle -->
    <button class="theme-toggle" @click="theme.toggle" :title="theme.dark ? 'Passa a tema chiaro' : 'Passa a tema scuro'">
      <svg v-if="theme.dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
      </svg>
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
      </svg>
    </button>
  </nav>
</template>

<style scoped>
.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
  height: var(--nav-h);
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 1px 6px rgba(0,0,0,.06);
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 20px;
}

.navbar__logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  color: var(--primary);
  flex-shrink: 0;
}

.navbar__links {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1;
}

.nav-link {
  padding: 6px 12px;
  border-radius: 7px;
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
  text-decoration: none;
  transition: background .15s, color .15s;
}
.nav-link:hover { background: var(--bg); color: var(--text); }
.nav-link--active { background: var(--bg); color: var(--primary); font-weight: 600; }

.month-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.month-nav__btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: var(--bg);
  color: var(--text);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
  cursor: pointer;
  transition: background .15s;
}
.month-nav__btn:hover { background: var(--border); }

.month-nav__label {
  font-size: 14px;
  font-weight: 600;
  min-width: 128px;
  text-align: center;
}

.theme-toggle {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background .15s, color .15s;
  flex-shrink: 0;
}
.theme-toggle:hover { background: var(--border); color: var(--text); }
.blur-active { background: var(--primary) !important; color: #fff !important; border-color: var(--primary) !important; }

@media (max-width: 700px) {
  .navbar__logo-text { display: none; }
  .navbar__links { display: none; }
  .month-nav__label { min-width: 100px; font-size: 13px; }
}
</style>
