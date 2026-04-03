<script setup>
import { ref, computed } from 'vue'
import ExpenseForm from '@/components/ExpenseForm.vue'
import ExpenseTable from '@/components/ExpenseTable.vue'
import { useFinancesStore, CATEGORIES } from '@/stores/finances'
import { fmt, fmtDate } from '@/utils/formatters'

const store = useFinancesStore()
const filter     = ref('tutte')    // 'tutte' | 'variabili' | 'fisse'
const typeFilter = ref('tutte')    // 'tutte' | 'lavoro' | 'personale'
const showForm   = ref(true)
const showIncomeForm = ref(false)

// ── Income form state ──
const incomeForm = ref({
  date:      new Date().toISOString().slice(0, 10),
  accountId: '',
  category:  CATEGORIES[0],
  name:      '',
  amount:    '',
})
const incomeError   = ref('')
const incomeSaved   = ref(false)

function resetIncomeForm() {
  incomeForm.value = {
    date:      new Date().toISOString().slice(0, 10),
    accountId: store.mainAccount?.id ?? '',
    category:  CATEGORIES[0],
    name:      '',
    amount:    '',
  }
  incomeError.value = ''
}

async function submitIncome() {
  incomeError.value = ''
  const { date, accountId, category, name, amount } = incomeForm.value
  if (!name.trim())           { incomeError.value = 'Inserisci una descrizione'; return }
  if (!amount || isNaN(+amount) || +amount <= 0) { incomeError.value = 'Importo non valido'; return }
  await store.addIncome({ date, accountId: accountId || store.mainAccount?.id, category, name, amount: parseFloat(amount) })
  incomeSaved.value = true
  setTimeout(() => { incomeSaved.value = false }, 1800)
  resetIncomeForm()
}

async function removeIncome(id) {
  await store.deleteIncome(id)
}

// Sort incomes by date desc
const sortedIncomes = computed(() =>
  store.monthIncomes.slice().sort((a, b) => b.date.localeCompare(a.date))
)
</script>

<template>
  <div>

    <!-- ── Spese ── -->
    <section class="section">
      <div class="form-header">
        <div>
          <div class="page-title">Spese del mese</div>
          <div class="page-sub">Registra le spese variabili — le fisse si aggiornano da Impostazioni</div>
        </div>
        <button class="btn btn-primary btn-sm" @click="showForm = !showForm">
          <svg v-if="!showForm" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          {{ showForm ? 'Chiudi' : '+ Aggiungi spesa' }}
        </button>
      </div>

      <div v-if="showForm" class="form-panel">
        <ExpenseForm />
      </div>
    </section>

    <!-- Filters + table -->
    <section class="section">
      <div class="toolbar">
        <div class="toolbar__left">
          <div class="filter-tabs">
            <button
              v-for="opt in [{ v:'tutte', l:'Tutte' }, { v:'fisse', l:'Fisse' }, { v:'variabili', l:'Variabili' }]"
              :key="opt.v"
              class="filter-tab"
              :class="{ active: filter === opt.v }"
              @click="filter = opt.v"
            >{{ opt.l }}</button>
          </div>
        </div>
        <div class="toolbar__right">
          <select v-model="typeFilter" class="filter-select">
            <option value="tutte">Tutti i tipi</option>
            <option value="lavoro">Lavoro</option>
            <option value="personale">Personale</option>
          </select>
        </div>
      </div>

      <div style="margin-top: 12px;">
        <ExpenseTable :filter="filter" :typeFilter="typeFilter" />
      </div>
    </section>

    <!-- ── Entrate ── -->
    <section class="section">
      <div class="form-header">
        <div>
          <div class="page-title income-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="color:var(--success)">
              <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
            </svg>
            Entrate del mese
          </div>
          <div class="page-sub">Entrate extra (freelance, rimborsi, ecc.) — non include lo stipendio</div>
        </div>
        <button class="btn btn-income btn-sm" @click="showIncomeForm = !showIncomeForm">
          <svg v-if="!showIncomeForm" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          {{ showIncomeForm ? 'Chiudi' : '+ Aggiungi entrata' }}
        </button>
      </div>

      <!-- Income form -->
      <div v-if="showIncomeForm" class="form-panel">
        <div class="card card-pad income-form-card">
          <div class="income-form-grid">

            <div class="field">
              <label>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Data
              </label>
              <input type="date" v-model="incomeForm.date" />
            </div>

            <div class="field">
              <label>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                Conto
              </label>
              <select v-model="incomeForm.accountId">
                <option v-for="a in store.accounts" :key="a.id" :value="a.id">{{ a.name }}</option>
              </select>
            </div>

            <div class="field">
              <label>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                Categoria
              </label>
              <select v-model="incomeForm.category">
                <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>

            <div class="field">
              <label>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                Descrizione
              </label>
              <input type="text" v-model="incomeForm.name" placeholder="es. Rimborso spese, Freelance..." />
            </div>

            <div class="field">
              <label>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
                Importo (€)
              </label>
              <input type="number" v-model="incomeForm.amount" placeholder="0.00" min="0" step="0.01" />
            </div>

          </div>

          <div v-if="incomeError" class="field-error" style="margin-top: 8px;">{{ incomeError }}</div>

          <div style="margin-top: 14px; display: flex; align-items: center; gap: 10px;">
            <button class="btn btn-income" @click="submitIncome">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Aggiungi entrata
            </button>
            <transition name="fade">
              <span v-if="incomeSaved" class="saved-badge">✓ Salvata</span>
            </transition>
          </div>
        </div>
      </div>

      <!-- Income list -->
      <div class="card" style="margin-top: 12px;">
        <div v-if="sortedIncomes.length === 0" class="empty-state">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
          </svg>
          <p>Nessuna entrata registrata per questo mese</p>
        </div>

        <div v-else>
          <div class="income-summary-row">
            <span class="income-summary-label">Totale entrate extra</span>
            <span class="income-summary-val amount">{{ fmt(store.totalMonthIncomes) }}</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Descrizione</th>
                  <th>Conto</th>
                  <th>Categoria</th>
                  <th style="text-align:right">Importo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="inc in sortedIncomes" :key="inc.id">
                  <td class="muted-sm">{{ fmtDate(inc.date) }}</td>
                  <td>{{ inc.name }}</td>
                  <td class="muted-sm">{{ store.accounts.find(a => a.id === inc.accountId)?.name ?? '—' }}</td>
                  <td class="muted-sm">{{ inc.category }}</td>
                  <td style="text-align:right">
                    <span class="exp-amount amount-pos">+{{ fmt(inc.amount) }}</span>
                  </td>
                  <td>
                    <button class="btn-icon danger" @click="removeIncome(inc.id)" title="Elimina">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

  </div>
</template>

<style scoped>
.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.page-title { font-size: 18px; font-weight: 700; }
.page-sub   { font-size: 12px; color: var(--muted); margin-top: 2px; }
.income-title { display: flex; align-items: center; gap: 6px; color: var(--success); }

.form-panel { animation: slideDown .15s ease; }
@keyframes slideDown {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.toolbar__left { display: flex; align-items: center; gap: 10px; }
.toolbar__right { display: flex; align-items: center; gap: 8px; }

/* Filter tabs */
.filter-tabs {
  display: flex;
  background: var(--surface2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 3px;
  gap: 2px;
}
.filter-tab {
  padding: 5px 14px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  border: none;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition: all .12s;
}
.filter-tab:hover { color: var(--text); }
.filter-tab.active {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0,0,0,.12);
}

.filter-select {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
}
.filter-select:focus { border-color: var(--primary); }

/* Income */
.btn-income {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 18px;
  border-radius: 7px;
  font-size: 14px;
  font-weight: 600;
  background: var(--success);
  color: #fff;
  border: none;
  cursor: pointer;
  transition: opacity .15s;
  white-space: nowrap;
}
.btn-income.btn-sm { height: 32px; padding: 0 12px; font-size: 13px; border-radius: 6px; }
.btn-income:hover { opacity: .85; }

.income-form-card { border-top: 3px solid var(--success); }

.income-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.income-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--surface2);
  border-radius: var(--radius) var(--radius) 0 0;
}
.income-summary-label { font-size: 13px; color: var(--muted); font-weight: 500; }
.income-summary-val   { font-size: 16px; color: var(--success); }

.exp-amount { font-weight: 600; font-variant-numeric: tabular-nums; }
.muted-sm   { font-size: 13px; color: var(--muted); }

.saved-badge {
  font-size: 13px;
  color: var(--success);
  font-weight: 600;
}

.fade-enter-active, .fade-leave-active { transition: opacity .3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
