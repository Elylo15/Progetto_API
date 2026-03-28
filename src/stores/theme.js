import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const dark = ref(localStorage.getItem('portale_spese_theme') === 'dark')

  function apply() {
    document.documentElement.setAttribute('data-theme', dark.value ? 'dark' : 'light')
    localStorage.setItem('portale_spese_theme', dark.value ? 'dark' : 'light')
  }

  function init() {
    apply()
  }

  function toggle() {
    dark.value = !dark.value
    apply()
  }

  return { dark, init, toggle }
})
