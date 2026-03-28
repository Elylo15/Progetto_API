import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { monthYM } from '@/utils/formatters'

const STORAGE_KEY = 'portale_spese_v2'

export const CATEGORIES = [
  'Macchina', 'Abbonamenti', 'Assicurazione', 'Telefono',
  'Trasporti', 'Cibo', 'Svago', 'Salute', 'Abbigliamento', 'Altro'
]

export const CATEGORY_COLORS = {
  Macchina:      '#1A56DB',
  Abbonamenti:   '#9333EA',
  Assicurazione: '#EF4444',
  Telefono:      '#F59E0B',
  Trasporti:     '#EC4899',
  Cibo:          '#057A55',
  Svago:         '#6366F1',
  Salute:        '#06B6D4',
  Abbigliamento: '#F97316',
  Altro:         '#6B7280',
}

const DEFAULT_STATE = () => ({
  accounts: [
    { id: 'intesa',  name: 'INTESA',  color: '#1A56DB', salary: 1500,   balance: 1008.67 },
    { id: 'revolut', name: 'REVOLUT', color: '#00B9F1', salary: 0,      balance: 2332.68 },
  ],
  fixedExpenses: [
    { id: 'f1', accountId: 'intesa',  category: 'Macchina',      name: 'Rata leasing',  amount: 316.00, type: 'personale' },
    { id: 'f2', accountId: 'intesa',  category: 'Abbonamenti',   name: 'SIM',           amount: 10.00,  type: 'personale' },
    { id: 'f3', accountId: 'intesa',  category: 'Assicurazione', name: 'Assicurazione', amount: 244.00, type: 'personale' },
    { id: 'f4', accountId: 'intesa',  category: 'Telefono',      name: 'Telefono',      amount: 65.10,  type: 'personale' },
    { id: 'f5', accountId: 'intesa',  category: 'Trasporti',     name: 'Benzina',       amount: 39.60,  type: 'lavoro'    },
    { id: 'f6', accountId: 'revolut', category: 'Abbonamenti',   name: 'Claude AI',     amount: 21.96,  type: 'lavoro'    },
    { id: 'f7', accountId: 'revolut', category: 'Abbonamenti',   name: 'Netflix',       amount: 7.00,   type: 'personale' },
    { id: 'f8', accountId: 'revolut', category: 'Abbonamenti',   name: 'Spotify',       amount: 3.50,   type: 'personale' },
  ],
  variableExpenses: [],
  categoryBudgets: Object.fromEntries(CATEGORIES.map(c => [c, 0])),
})

export const useFinancesStore = defineStore('finances', () => {
  // ── Load from storage ──
  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return DEFAULT_STATE()
      const d = JSON.parse(raw)
      CATEGORIES.forEach(c => {
        if (!(c in d.categoryBudgets)) d.categoryBudgets[c] = 0
      })
      return d
    } catch {
      return DEFAULT_STATE()
    }
  }

  const stored = loadStorage()

  // ── State ──
  const currentMonth     = ref(monthYM())
  const accounts         = ref(stored.accounts)
  const fixedExpenses    = ref(stored.fixedExpenses)
  const variableExpenses = ref(stored.variableExpenses)
  const categoryBudgets  = ref(stored.categoryBudgets)

  // ── Persist ──
  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      accounts: accounts.value,
      fixedExpenses: fixedExpenses.value,
      variableExpenses: variableExpenses.value,
      categoryBudgets: categoryBudgets.value,
    }))
  }

  // ── Getters ──
  const monthVariableExpenses = computed(() =>
    variableExpenses.value.filter(e => e.date.startsWith(currentMonth.value))
  )

  const allMonthExpenses = computed(() => [
    ...fixedExpenses.value.map(f => ({ ...f, isFixed: true, date: currentMonth.value + '-01' })),
    ...monthVariableExpenses.value.map(e => ({ ...e, isFixed: false })),
  ])

  const totalByCategory = computed(() => {
    const t = Object.fromEntries(CATEGORIES.map(c => [c, 0]))
    allMonthExpenses.value.forEach(e => {
      if (e.category in t) t[e.category] = (t[e.category] || 0) + e.amount
    })
    return t
  })

  const totalExpenses = computed(() =>
    allMonthExpenses.value.reduce((s, e) => s + e.amount, 0)
  )

  const totalFixedExpenses = computed(() =>
    fixedExpenses.value.reduce((s, e) => s + e.amount, 0)
  )

  const totalVariableExpenses = computed(() =>
    monthVariableExpenses.value.reduce((s, e) => s + e.amount, 0)
  )

  const totalSalary = computed(() =>
    accounts.value.reduce((s, a) => s + (a.salary || 0), 0)
  )

  const totalBalance = computed(() =>
    accounts.value.reduce((s, a) => s + (a.balance || 0), 0)
  )

  const estimatedSavings = computed(() =>
    totalSalary.value - totalExpenses.value
  )

  const balanceAfterExpenses = computed(() => {
    const result = {}
    accounts.value.forEach(acc => {
      const accFixed = fixedExpenses.value
        .filter(f => f.accountId === acc.id)
        .reduce((s, f) => s + f.amount, 0)
      const accVar = monthVariableExpenses.value
        .filter(e => e.accountId === acc.id)
        .reduce((s, e) => s + e.amount, 0)
      result[acc.id] = (acc.balance || 0) - accFixed - accVar + (acc.salary || 0)
    })
    return result
  })

  const expensesByType = computed(() => {
    const all = allMonthExpenses.value
    return {
      lavoro:    all.filter(e => e.type === 'lavoro').reduce((s, e) => s + e.amount, 0),
      personale: all.filter(e => e.type === 'personale').reduce((s, e) => s + e.amount, 0),
    }
  })

  // ── Actions ──
  function setCurrentMonth(ym) {
    currentMonth.value = ym
  }

  function addVariableExpense({ date, accountId, category, name, amount, type }) {
    variableExpenses.value.push({
      id: crypto.randomUUID(),
      date,
      accountId,
      category,
      name: name.trim(),
      amount: Math.round(amount * 100) / 100,
      type,
    })
    persist()
  }

  function updateVariableExpense(id, data) {
    const idx = variableExpenses.value.findIndex(e => e.id === id)
    if (idx === -1) return
    variableExpenses.value[idx] = {
      ...variableExpenses.value[idx],
      ...data,
      amount: Math.round(data.amount * 100) / 100,
    }
    persist()
  }

  function deleteVariableExpense(id) {
    variableExpenses.value = variableExpenses.value.filter(e => e.id !== id)
    persist()
  }

  function updateAccounts(newAccounts) {
    accounts.value = newAccounts
    persist()
  }

  function addFixedExpense(expense) {
    fixedExpenses.value.push({ ...expense, id: crypto.randomUUID() })
    persist()
  }

  function updateFixedExpense(id, data) {
    const idx = fixedExpenses.value.findIndex(e => e.id === id)
    if (idx === -1) return
    fixedExpenses.value[idx] = { ...fixedExpenses.value[idx], ...data }
    persist()
  }

  function deleteFixedExpense(id) {
    fixedExpenses.value = fixedExpenses.value.filter(e => e.id !== id)
    persist()
  }

  function updateCategoryBudgets(budgets) {
    categoryBudgets.value = { ...categoryBudgets.value, ...budgets }
    persist()
  }

  return {
    // state
    currentMonth,
    accounts,
    fixedExpenses,
    variableExpenses,
    categoryBudgets,
    // getters
    monthVariableExpenses,
    allMonthExpenses,
    totalByCategory,
    totalExpenses,
    totalFixedExpenses,
    totalVariableExpenses,
    totalSalary,
    totalBalance,
    estimatedSavings,
    balanceAfterExpenses,
    expensesByType,
    // actions
    setCurrentMonth,
    addVariableExpense,
    updateVariableExpense,
    deleteVariableExpense,
    updateAccounts,
    addFixedExpense,
    updateFixedExpense,
    deleteFixedExpense,
    updateCategoryBudgets,
  }
})
