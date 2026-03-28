import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { monthYM } from '@/utils/formatters'
import { supabase } from '@/lib/supabase'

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

export const useFinancesStore = defineStore('finances', () => {

  // ── State ──
  const currentMonth     = ref(monthYM())
  const accounts         = ref([])
  const fixedExpenses    = ref([])
  const variableExpenses = ref([])
  const categoryBudgets  = ref(Object.fromEntries(CATEGORIES.map(c => [c, 0])))
  const monthlySavingsTransfer = ref(300)
  const loading          = ref(true)

  // ── Init: carica tutto da Supabase ──
  async function init() {
    loading.value = true
    try {
      const [
        { data: accs },
        { data: fixed },
        { data: variable },
        { data: budgets },
        { data: settings },
      ] = await Promise.all([
        supabase.from('accounts').select('*'),
        supabase.from('fixed_expenses').select('*'),
        supabase.from('variable_expenses').select('*'),
        supabase.from('category_budgets').select('*'),
        supabase.from('settings').select('*'),
      ])

      if (accs)     accounts.value = accs.map(a => ({ id: a.id, name: a.name, color: a.color, balance: a.balance, salary: a.salary, isMain: a.is_main, isSavings: a.is_savings }))
      if (fixed)    fixedExpenses.value = fixed.map(e => ({ id: e.id, accountId: e.account_id, category: e.category, name: e.name, amount: e.amount, type: e.type, dayOfMonth: e.day_of_month }))
      if (variable) variableExpenses.value = variable.map(e => ({ id: e.id, accountId: e.account_id, category: e.category, name: e.name, amount: e.amount, type: e.type, date: e.date }))
      if (budgets)  {
        const b = Object.fromEntries(CATEGORIES.map(c => [c, 0]))
        budgets.forEach(r => { b[r.category] = r.budget })
        categoryBudgets.value = b
      }
      if (settings) {
        const s = Object.fromEntries(settings.map(r => [r.key, r.value]))
        if (s.monthlySavingsTransfer) monthlySavingsTransfer.value = parseFloat(s.monthlySavingsTransfer)
      }
    } finally {
      loading.value = false
    }
  }

  // ── Helpers ──
  const mainAccount    = computed(() => accounts.value.find(a => a.isMain)    ?? accounts.value[0])
  const savingsAccount = computed(() => accounts.value.find(a => a.isSavings) ?? accounts.value[1])

  const daysInMonth = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return new Date(y, m, 0).getDate()
  })

  // ── Expense getters ──
  const monthVariableExpenses = computed(() =>
    variableExpenses.value.filter(e => e.date.startsWith(currentMonth.value))
  )

  const fixedExpensesWithDate = computed(() =>
    fixedExpenses.value.map(e => {
      const [y, m] = currentMonth.value.split('-')
      const day    = Math.min(e.dayOfMonth ?? 1, daysInMonth.value)
      const date   = `${y}-${m}-${String(day).padStart(2, '0')}`
      return { ...e, isFixed: true, date }
    })
  )

  const allMonthExpenses = computed(() => [
    ...fixedExpensesWithDate.value,
    ...monthVariableExpenses.value.map(e => ({ ...e, isFixed: false })),
  ])

  // ── Totali per account ──
  const fixedByAccount = computed(() => {
    const result = {}
    accounts.value.forEach(a => { result[a.id] = 0 })
    fixedExpenses.value.forEach(e => { result[e.accountId] = (result[e.accountId] ?? 0) + e.amount })
    return result
  })

  const variableByAccount = computed(() => {
    const result = {}
    accounts.value.forEach(a => { result[a.id] = 0 })
    monthVariableExpenses.value.forEach(e => { result[e.accountId] = (result[e.accountId] ?? 0) + e.amount })
    return result
  })

  // ── INTESA logic ──
  const intesaSalary        = computed(() => mainAccount.value?.salary ?? 0)
  const intesaFixedTotal    = computed(() => fixedByAccount.value[mainAccount.value?.id] ?? 0)
  const intesaVariableTotal = computed(() => variableByAccount.value[mainAccount.value?.id] ?? 0)

  function effectiveBankingDay(dayOfMonth, year, month) {
    const maxDay = new Date(year, month, 0).getDate()
    const d = new Date(year, month - 1, Math.min(dayOfMonth, maxDay))
    const dow = d.getDay()
    if (dow === 6) d.setDate(d.getDate() + 2)
    if (dow === 0) d.setDate(d.getDate() + 1)
    return d.getDate()
  }

  const todayDay = computed(() => {
    const now = new Date()
    const [y, m] = currentMonth.value.split('-').map(Number)
    const isCurrentMonth = now.getFullYear() === y && now.getMonth() + 1 === m
    return isCurrentMonth ? now.getDate() : 32
  })

  const intesaFixedPaid = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== mainAccount.value?.id) return false
      return effectiveBankingDay(e.dayOfMonth ?? 1, y, m) < todayDay.value
    })
  })

  const intesaFixedUpcoming = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== mainAccount.value?.id) return false
      return effectiveBankingDay(e.dayOfMonth ?? 1, y, m) >= todayDay.value
    })
  })

  const intesaFixedUpcomingTotal = computed(() => intesaFixedUpcoming.value.reduce((s, e) => s + e.amount, 0))
  const intesaFixedPaidTotal     = computed(() => intesaFixedPaid.value.reduce((s, e) => s + e.amount, 0))

  const saldoCalcolato        = computed(() => (mainAccount.value?.balance ?? 0) - intesaVariableTotal.value)
  const saldoPrevistoFineMese = computed(() => saldoCalcolato.value - intesaFixedUpcomingTotal.value)

  const disponibile = computed(() => intesaSalary.value - intesaFixedTotal.value - monthlySavingsTransfer.value)
  const disponibileRimanente = computed(() => disponibile.value - intesaVariableTotal.value)
  const budgetGiornaliero    = computed(() => disponibile.value / daysInMonth.value)
  const budgetGiornalieroRimanente = computed(() => {
    const today = new Date()
    const [y, m] = currentMonth.value.split('-').map(Number)
    const isCurrentMonth = today.getFullYear() === y && today.getMonth() + 1 === m
    if (!isCurrentMonth) return budgetGiornaliero.value
    const daysLeft = daysInMonth.value - today.getDate() + 1
    return daysLeft > 0 ? disponibileRimanente.value / daysLeft : 0
  })

  // ── REVOLUT logic ──
  const revolutFixedTotal    = computed(() => fixedByAccount.value[savingsAccount.value?.id] ?? 0)
  const revolutVariableTotal = computed(() => variableByAccount.value[savingsAccount.value?.id] ?? 0)
  const revolutSavingsGrowth = computed(() => monthlySavingsTransfer.value - revolutFixedTotal.value - revolutVariableTotal.value)

  const revolutFixedPaid = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== savingsAccount.value?.id) return false
      return effectiveBankingDay(e.dayOfMonth ?? 1, y, m) < todayDay.value
    })
  })

  const revolutFixedUpcoming = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== savingsAccount.value?.id) return false
      return effectiveBankingDay(e.dayOfMonth ?? 1, y, m) >= todayDay.value
    })
  })

  const revolutFixedUpcomingTotal = computed(() => revolutFixedUpcoming.value.reduce((s, e) => s + e.amount, 0))
  const saldoCalcolatoRevolut     = computed(() => (savingsAccount.value?.balance ?? 0) - revolutVariableTotal.value)
  const saldoPrevistoRevolut      = computed(() => saldoCalcolatoRevolut.value - revolutFixedUpcomingTotal.value)

  // ── Totali globali ──
  const totalByCategory = computed(() => {
    const t = Object.fromEntries(CATEGORIES.map(c => [c, 0]))
    allMonthExpenses.value.forEach(e => { if (e.category in t) t[e.category] = (t[e.category] || 0) + e.amount })
    return t
  })

  const totalExpenses         = computed(() => allMonthExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalFixedExpenses    = computed(() => fixedExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalVariableExpenses = computed(() => monthVariableExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalSalary           = computed(() => accounts.value.reduce((s, a) => s + (a.salary || 0), 0))
  const totalBalance          = computed(() => accounts.value.reduce((s, a) => s + (a.balance || 0), 0))
  const estimatedSavings      = computed(() => totalSalary.value - totalExpenses.value)

  const fixedExpensesSortedByDay = computed(() =>
    fixedExpensesWithDate.value.slice().sort((a, b) => (a.dayOfMonth ?? 1) - (b.dayOfMonth ?? 1))
  )

  const expensesByType = computed(() => {
    const all = allMonthExpenses.value
    return {
      lavoro:    all.filter(e => e.type === 'lavoro').reduce((s, e) => s + e.amount, 0),
      personale: all.filter(e => e.type === 'personale').reduce((s, e) => s + e.amount, 0),
    }
  })

  const balanceAfterExpenses = computed(() => {
    const result = {}
    accounts.value.forEach(acc => {
      result[acc.id] = (acc.balance || 0) - (fixedByAccount.value[acc.id] || 0) - (variableByAccount.value[acc.id] || 0) + (acc.salary || 0)
    })
    if (savingsAccount.value) result[savingsAccount.value.id] = (result[savingsAccount.value.id] || 0) + monthlySavingsTransfer.value
    if (mainAccount.value)    result[mainAccount.value.id]    = (result[mainAccount.value.id] || 0)    - monthlySavingsTransfer.value
    return result
  })

  const pronosticoRisparmio = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    const prev   = new Date(y, m - 2, 1)
    const prevYM = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`
    const mainId = mainAccount.value?.id
    if (!mainId) return null
    const prevVariable = variableExpenses.value
      .filter(e => e.date.startsWith(prevYM) && e.accountId === mainId)
      .reduce((s, e) => s + e.amount, 0)
    const hasData   = variableExpenses.value.some(e => e.date.startsWith(prevYM))
    const prevTotal = intesaFixedTotal.value + prevVariable
    const salary    = mainAccount.value?.salary ?? 0
    return { prevYM, prevVariable, prevTotal, pronostico: Math.max(0, salary - prevTotal), hasData }
  })

  // ── Actions ──
  function setCurrentMonth(ym) { currentMonth.value = ym }

  async function addVariableExpense({ date, accountId, category, name, amount, type }) {
    const id     = crypto.randomUUID()
    const amount_ = Math.round(amount * 100) / 100
    variableExpenses.value.push({ id, date, accountId, category, name: name.trim(), amount: amount_, type })
    await supabase.from('variable_expenses').insert({
      id, account_id: accountId, category, name: name.trim(), amount: amount_, type, date
    })
  }

  async function updateVariableExpense(id, data) {
    const idx = variableExpenses.value.findIndex(e => e.id === id)
    if (idx === -1) return
    const amount_ = Math.round(data.amount * 100) / 100
    variableExpenses.value[idx] = { ...variableExpenses.value[idx], ...data, amount: amount_ }
    await supabase.from('variable_expenses').update({
      account_id: data.accountId, category: data.category, name: data.name.trim(),
      amount: amount_, type: data.type, date: data.date
    }).eq('id', id)
  }

  async function deleteVariableExpense(id) {
    variableExpenses.value = variableExpenses.value.filter(e => e.id !== id)
    await supabase.from('variable_expenses').delete().eq('id', id)
  }

  async function updateAccounts(newAccounts) {
    accounts.value = newAccounts
    await Promise.all(newAccounts.map(a =>
      supabase.from('accounts').update({
        name: a.name, color: a.color, balance: a.balance,
        salary: a.salary, is_main: a.isMain, is_savings: a.isSavings
      }).eq('id', a.id)
    ))
  }

  async function addFixedExpense(expense) {
    const id = crypto.randomUUID()
    fixedExpenses.value.push({ ...expense, id })
    await supabase.from('fixed_expenses').insert({
      id, account_id: expense.accountId, category: expense.category,
      name: expense.name, amount: expense.amount, type: expense.type,
      day_of_month: expense.dayOfMonth
    })
  }

  async function updateFixedExpense(id, data) {
    const idx = fixedExpenses.value.findIndex(e => e.id === id)
    if (idx === -1) return
    fixedExpenses.value[idx] = { ...fixedExpenses.value[idx], ...data }
    await supabase.from('fixed_expenses').update({
      account_id: data.accountId, category: data.category, name: data.name,
      amount: data.amount, type: data.type, day_of_month: data.dayOfMonth
    }).eq('id', id)
  }

  async function deleteFixedExpense(id) {
    fixedExpenses.value = fixedExpenses.value.filter(e => e.id !== id)
    await supabase.from('fixed_expenses').delete().eq('id', id)
  }

  async function updateCategoryBudgets(budgets) {
    categoryBudgets.value = { ...categoryBudgets.value, ...budgets }
    await Promise.all(
      Object.entries(budgets).map(([category, budget]) =>
        supabase.from('category_budgets').upsert({ category, budget })
      )
    )
  }

  async function updateMonthlySavingsTransfer(val) {
    monthlySavingsTransfer.value = val
    await supabase.from('settings').upsert({ key: 'monthlySavingsTransfer', value: String(val) })
  }

  return {
    // state
    currentMonth, accounts, fixedExpenses, variableExpenses,
    categoryBudgets, monthlySavingsTransfer, loading,
    // derived
    mainAccount, savingsAccount, daysInMonth,
    monthVariableExpenses, fixedExpensesWithDate, fixedExpensesSortedByDay, allMonthExpenses,
    totalByCategory, totalExpenses, totalFixedExpenses, totalVariableExpenses,
    totalSalary, totalBalance, estimatedSavings, expensesByType, balanceAfterExpenses,
    // INTESA
    intesaSalary, intesaFixedTotal, intesaVariableTotal,
    intesaFixedPaid, intesaFixedUpcoming, intesaFixedUpcomingTotal, intesaFixedPaidTotal,
    saldoCalcolato, saldoPrevistoFineMese,
    disponibile, disponibileRimanente, budgetGiornaliero, budgetGiornalieroRimanente,
    // REVOLUT
    revolutFixedTotal, revolutVariableTotal, revolutSavingsGrowth,
    revolutFixedPaid, revolutFixedUpcoming, revolutFixedUpcomingTotal,
    saldoCalcolatoRevolut, saldoPrevistoRevolut,
    // Pronostico
    pronosticoRisparmio,
    // actions
    init, setCurrentMonth,
    addVariableExpense, updateVariableExpense, deleteVariableExpense,
    updateAccounts, addFixedExpense, updateFixedExpense, deleteFixedExpense,
    updateCategoryBudgets, updateMonthlySavingsTransfer,
  }
})
