import { createRouter, createWebHashHistory } from 'vue-router'
import Dashboard from '@/views/Dashboard.vue'
import SpeseView from '@/views/SpeseView.vue'
import BudgetView from '@/views/BudgetView.vue'
import ImpostazioniView from '@/views/ImpostazioniView.vue'

const routes = [
  { path: '/',              name: 'dashboard',    component: Dashboard },
  { path: '/spese',         name: 'spese',        component: SpeseView },
  { path: '/budget',        name: 'budget',       component: BudgetView },
  { path: '/impostazioni',  name: 'impostazioni', component: ImpostazioniView },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
