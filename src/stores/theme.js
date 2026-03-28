import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const dark    = ref(localStorage.getItem('portale_spese_theme') === 'dark')
  const blurred = ref(false)

  function apply() {
    document.documentElement.setAttribute('data-theme', dark.value ? 'dark' : 'light')
    localStorage.setItem('portale_spese_theme', dark.value ? 'dark' : 'light')
  }

  function applyBlur() {
    document.documentElement.setAttribute('data-blurred', blurred.value ? 'true' : 'false')
  }

  function init() {
    apply()
    applyBlur()
  }

  function toggle() {
    dark.value = !dark.value
    apply()
  }

  function toggleBlur() {
    blurred.value = !blurred.value
    applyBlur()
  }

  return { dark, blurred, init, toggle, toggleBlur }
})
