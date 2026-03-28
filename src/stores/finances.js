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
    { id: 'intesa',  name: 'INTESA',  color: '#1A56DB', salary: 1500,   balance: 1008.67, isMain: true,    isSavings: false },
    { id: 'revolut', name: 'REVOLUT', color: '#00B9F1', salary: 0,      balance: 2332.68, isMain: false,   isSavings: true  },
  ],
  // dayOfMonth = giorno del mese in cui esce il pagamento
  fixedExpenses: [
    { id: 'f1', accountId: 'intesa',  category: 'Macchina',      name: 'Rata leasing',  amount: 316.00, type: 'personale', dayOfMonth: 15 },
    { id: 'f2', accountId: 'intesa',  category: 'Abbonamenti',   name: 'SIM',           amount: 10.00,  type: 'personale', dayOfMonth: 1  },
    { id: 'f3', accountId: 'intesa',  category: 'Assicurazione', name: 'Assicurazione', amount: 244.00, type: 'personale', dayOfMonth: 5  },
    { id: 'f4', accountId: 'intesa',  category: 'Telefono',      name: 'Telefono',      amount: 65.10,  type: 'personale', dayOfMonth: 10 },
    { id: 'f5', accountId: 'intesa',  category: 'Trasporti',     name: 'Benzina',       amount: 39.60,  type: 'lavoro',    dayOfMonth: 20 },
    { id: 'f6', accountId: 'revolut', category: 'Abbonamenti',   name: 'Claude AI',     amount: 21.96,  type: 'lavoro',    dayOfMonth: 28 },
    { id: 'f7', accountId: 'revolut', category: 'Abbonamenti',   name: 'Netflix',       amount: 7.00,   type: 'personale', dayOfMonth: 1  },
    { id: 'f8', accountId: 'revolut', category: 'Abbonamenti',   name: 'Spotify',       amount: 3.50,   type: 'personale', dayOfMonth: 1  },
  ],
  variableExpenses: [],
  categoryBudgets: Object.fromEntries(CATEGORIES.map(c => [c, 0])),
  // Quanto trasferisci su Revolut ogni mese come risparmio
  monthlySavingsTransfer: 300,
})

export const useFinancesStore = defineStore('finances', () => {

  function loadStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return DEFAULT_STATE()
      const d = JSON.parse(raw)
      CATEGORIES.forEach(c => {
        if (!(c in d.categoryBudgets)) d.categoryBudgets[c] = 0
      })
      // migrate: add missing fields
      if (d.monthlySavingsTransfer === undefined) d.monthlySavingsTransfer = 300
      d.fixedExpenses?.forEach(e => {
        if (e.dayOfMonth === undefined) e.dayOfMonth = 1
      })
      d.accounts?.forEach(a => {
        if (a.isMain === undefined)    a.isMain    = a.id === 'intesa'
        if (a.isSavings === undefined) a.isSavings = a.id === 'revolut'
      })
      return d
    } catch {
      return DEFAULT_STATE()
    }
  }

  const stored = loadStorage()

  // ── State ──
  const currentMonth           = ref(monthYM())
  const accounts               = ref(stored.accounts)
  const fixedExpenses          = ref(stored.fixedExpenses)
  const variableExpenses       = ref(stored.variableExpenses)
  const categoryBudgets        = ref(stored.categoryBudgets)
  const monthlySavingsTransfer = ref(stored.monthlySavingsTransfer ?? 300)

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      accounts:               accounts.value,
      fixedExpenses:          fixedExpenses.value,
      variableExpenses:       variableExpenses.value,
      categoryBudgets:        categoryBudgets.value,
      monthlySavingsTransfer: monthlySavingsTransfer.value,
    }))
  }

  // ── Helpers ──
  const mainAccount    = computed(() => accounts.value.find(a => a.isMain)    ?? accounts.value[0])
  const savingsAccount = computed(() => accounts.value.find(a => a.isSavings) ?? accounts.value[1])

  // Numero di giorni nel mese corrente
  const daysInMonth = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return new Date(y, m, 0).getDate()
  })

  // ── Expense getters ──
  const monthVariableExpenses = computed(() =>
    variableExpenses.value.filter(e => e.date.startsWith(currentMonth.value))
  )

  // Spese fisse con data effettiva nel mese corrente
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

  // Restituisce il giorno di addebito effettivo:
  // se il giorno cade di sabato → lunedì (+2), domenica → lunedì (+1)
  function effectiveBankingDay(dayOfMonth, year, month) {
    const maxDay = new Date(year, month, 0).getDate()
    const d = new Date(year, month - 1, Math.min(dayOfMonth, maxDay))
    const dow = d.getDay()
    if (dow === 6) d.setDate(d.getDate() + 2) // sabato → lunedì
    if (dow === 0) d.setDate(d.getDate() + 1) // domenica → lunedì
    return d.getDate()
  }

  // Giorno corrente nel mese selezionato (32 = tutto "già pagato" per mesi passati)
  const todayDay = computed(() => {
    const now = new Date()
    const [y, m] = currentMonth.value.split('-').map(Number)
    const isCurrentMonth = now.getFullYear() === y && now.getMonth() + 1 === m
    return isCurrentMonth ? now.getDate() : 32
  })

  // Spese fisse INTESA già uscite: il giorno bancario effettivo è già passato
  const intesaFixedPaid = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== mainAccount.value?.id) return false
      const bankDay = effectiveBankingDay(e.dayOfMonth ?? 1, y, m)
      return bankDay < todayDay.value
    })
  })

  // Spese fisse INTESA ancora in arrivo: il giorno bancario effettivo non è ancora passato
  const intesaFixedUpcoming = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== mainAccount.value?.id) return false
      const bankDay = effectiveBankingDay(e.dayOfMonth ?? 1, y, m)
      return bankDay >= todayDay.value
    })
  })

  const intesaFixedUpcomingTotal = computed(() =>
    intesaFixedUpcoming.value.reduce((s, e) => s + e.amount, 0)
  )

  const intesaFixedPaidTotal = computed(() =>
    intesaFixedPaid.value.reduce((s, e) => s + e.amount, 0)
  )

  // Saldo attuale calcolato:
  // Il saldo di partenza è il saldo REALE corrente (già include le fisse pagate).
  // Si sottraggono solo le spese variabili registrate dall'utente.
  const saldoCalcolato = computed(() =>
    (mainAccount.value?.balance ?? 0) - intesaVariableTotal.value
  )

  // Saldo previsto fine mese = saldo attuale − spese fisse ancora in arrivo
  const saldoPrevistoFineMese = computed(() =>
    saldoCalcolato.value - intesaFixedUpcomingTotal.value
  )

  // ── Pianificazione mese prossimo ──
  // Stipendio - spese fisse - risparmio (2 del mese) = disponibile per spese variabili
  const disponibile = computed(() =>
    intesaSalary.value - intesaFixedTotal.value - monthlySavingsTransfer.value
  )

  const disponibileRimanente = computed(() =>
    disponibile.value - intesaVariableTotal.value
  )

  const budgetGiornaliero = computed(() =>
    disponibile.value / daysInMonth.value
  )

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
  const revolutSavingsGrowth = computed(() =>
    monthlySavingsTransfer.value - revolutFixedTotal.value - revolutVariableTotal.value
  )

  // Spese fisse REVOLUT già uscite
  const revolutFixedPaid = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== savingsAccount.value?.id) return false
      const bankDay = effectiveBankingDay(e.dayOfMonth ?? 1, y, m)
      return bankDay < todayDay.value
    })
  })

  // Spese fisse REVOLUT ancora in arrivo
  const revolutFixedUpcoming = computed(() => {
    const [y, m] = currentMonth.value.split('-').map(Number)
    return fixedExpenses.value.filter(e => {
      if (e.accountId !== savingsAccount.value?.id) return false
      const bankDay = effectiveBankingDay(e.dayOfMonth ?? 1, y, m)
      return bankDay >= todayDay.value
    })
  })

  const revolutFixedUpcomingTotal = computed(() =>
    revolutFixedUpcoming.value.reduce((s, e) => s + e.amount, 0)
  )

  // Saldo attuale REVOLUT calcolato (saldo reale − variabili registrate)
  const saldoCalcolatoRevolut = computed(() =>
    (savingsAccount.value?.balance ?? 0) - revolutVariableTotal.value
  )

  // Saldo previsto fine mese REVOLUT = saldo attuale − fisse in arrivo
  const saldoPrevistoRevolut = computed(() =>
    saldoCalcolatoRevolut.value - revolutFixedUpcomingTotal.value
  )

  // ── Totali globali ──
  const totalByCategory = computed(() => {
    const t = Object.fromEntries(CATEGORIES.map(c => [c, 0]))
    allMonthExpenses.value.forEach(e => {
      if (e.category in t) t[e.category] = (t[e.category] || 0) + e.amount
    })
    return t
  })

  const totalExpenses         = computed(() => allMonthExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalFixedExpenses    = computed(() => fixedExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalVariableExpenses = computed(() => monthVariableExpenses.value.reduce((s, e) => s + e.amount, 0))
  const totalSalary           = computed(() => accounts.value.reduce((s, a) => s + (a.salary || 0), 0))
  const totalBalance          = computed(() => accounts.value.reduce((s, a) => s + (a.balance || 0), 0))
  const estimatedSavings      = computed(() => totalSalary.value - totalExpenses.value)

  // ── Pronostico risparmio (basato sul mese precedente) ──
  const pronosticoRisparmio = computed(() => {
    // calcola il mese precedente
    const [y, m] = currentMonth.value.split('-').map(Number)
    const prev   = new Date(y, m - 2, 1)
    const prevYM = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`

    const mainId = mainAccount.value?.id
    if (!mainId) return null

    // spese variabili del mese precedente su INTESA
    const prevVariable = variableExpenses.value
      .filter(e => e.date.startsWith(prevYM) && e.accountId === mainId)
      .reduce((s, e) => s + e.amount, 0)

    const hasData = variableExpenses.value.some(e => e.date.startsWith(prevYM))

    // spesa totale INTESA mese precedente = fisse + variabili
    const prevTotal   = intesaFixedTotal.value + prevVariable
    const salary      = mainAccount.value?.salary ?? 0
    // quanto puoi mettere da parte = stipendio - spese reali
    const pronostico  = salary - prevTotal

    return {
      prevYM,
      prevVariable,
      prevTotal,
      pronostico: Math.max(0, pronostico),
      hasData,
    }
  })
  const expensesByType        = computed(() => {
    const all = allMonthExpenses.value
    return {
      lavoro:    all.filter(e => e.type === 'lavoro').reduce((s, e) => s + e.amount, 0),
      personale: all.filter(e => e.type === 'personale').reduce((s, e) => s + e.amount, 0),
    }
  })

  const balanceAfterExpenses = computed(() => {
    const result = {}
    accounts.value.forEach(acc => {
      result[acc.id] = (acc.balance || 0)
        - (fixedByAccount.value[acc.id] || 0)
        - (variableByAccount.value[acc.id] || 0)
        + (acc.salary || 0)
    })
    // risparmio: su revolut arriva il trasferimento da intesa
    if (savingsAccount.value) {
      result[savingsAccount.value.id] = (result[savingsAccount.value.id] || 0) + monthlySavingsTransfer.value
    }
    // da intesa togli il trasferimento risparmio
    if (mainAccount.value) {
      result[mainAccount.value.id] = (result[mainAccount.value.id] || 0) - monthlySavingsTransfer.value
    }
    return result
  })

  // ── Spese fisse ordinate per giorno (utili per calendario) ──
  const fixedExpensesSortedByDay = computed(() =>
    fixedExpensesWithDate.value.slice().sort((a, b) => (a.dayOfMonth ?? 1) - (b.dayOfMonth ?? 1))
  )

  // ── Actions ──
  function setCurrentMonth(ym) { currentMonth.value = ym }

  function addVariableExpense({ date, accountId, category, name, amount, type }) {
    variableExpenses.value.push({
      id: crypto.randomUUID(),
      date, accountId, category,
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
      ...variableExpenses.value[idx], ...data,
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

  function updateMonthlySavingsTransfer(val) {
    monthlySavingsTransfer.value = val
    persist()
  }

  return {
    // state
    currentMonth, accounts, fixedExpenses, variableExpenses,
    categoryBudgets, monthlySavingsTransfer,
    // derived accounts
    mainAccount, savingsAccount,
    // getters
    daysInMonth,
    monthVariableExpenses,
    fixedExpensesWithDate,
    fixedExpensesSortedByDay,
    allMonthExpenses,
    totalByCategory,
    totalExpenses, totalFixedExpenses, totalVariableExpenses,
    totalSalary, totalBalance, estimatedSavings,
    expensesByType, balanceAfterExpenses,
    // INTESA
    intesaSalary, intesaFixedTotal, intesaVariableTotal,
    intesaFixedPaid, intesaFixedUpcoming, intesaFixedUpcomingTotal, intesaFixedPaidTotal,
    saldoCalcolato, saldoPrevistoFineMese,
    disponibile, disponibileRimanente,
    budgetGiornaliero, budgetGiornalieroRimanente,
    // REVOLUT
    revolutFixedTotal, revolutVariableTotal, revolutSavingsGrowth,
    revolutFixedPaid, revolutFixedUpcoming, revolutFixedUpcomingTotal,
    saldoCalcolatoRevolut, saldoPrevistoRevolut,
    // Pronostico
    pronosticoRisparmio,
    // actions
    setCurrentMonth,
    addVariableExpense, updateVariableExpense, deleteVariableExpense,
    updateAccounts,
    addFixedExpense, updateFixedExpense, deleteFixedExpense,
    updateCategoryBudgets, updateMonthlySavingsTransfer,
  }
})
