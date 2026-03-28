import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import { useFinancesStore } from '@/stores/finances'
import { useThemeStore } from '@/stores/theme'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)

const theme = useThemeStore()
theme.init()

const store = useFinancesStore()
store.init().then(() => {
  app.mount('#app')
})
