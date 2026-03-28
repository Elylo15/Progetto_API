<script setup>
import { ref, computed } from 'vue'
import { useFinancesStore, CATEGORY_COLORS } from '@/stores/finances'
import { fmt, fmtDate } from '@/utils/formatters'
import EditModal from '@/components/EditModal.vue'

const props = defineProps({
  filter:     { type: String, default: 'tutte' },
  typeFilter: { type: String, default: 'tutte' },
})

const store = useFinancesStore()
const editingExpense = ref(null)

// Giorno bancario effettivo (sabato→lunedì, domenica→lunedì)
function effectiveDateStr(expense) {
  const [y, m] = store.currentMonth.split('-').map(Number)
  const maxDay = new Date(y, m, 0).getDate()
  const d = new Date(y, m - 1, Math.min(expense.dayOfMonth ?? 1, maxDay))
  const dow = d.getDay()
  if (dow === 6) d.setDate(d.getDate() + 2)
  if (dow === 0) d.setDate(d.getDate() + 1)
  return `${y}-${String(m).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

const allExpenses = computed(() => {
  // Fixed: usa dayOfMonth con correzione weekend
  const fixed = store.fixedExpensesWithDate.map(e => ({
    ...e,
    isFixed: true,
    date: effectiveDateStr(e),
  }))
  const variable = store.monthVariableExpenses.map(e => ({ ...e, isFixed: false }))

  let list = []
  if (props.filter === 'fisse')         list = fixed
  else if (props.filter === 'variabili') list = variable
  else                                   list = [...fixed, ...variable]

  if (props.typeFilter !== 'tutte') {
    list = list.filter(e => e.type === props.typeFilter)
  }

  return list.slice().sort((a, b) => a.date.localeCompare(b.date))
})

const total         = computed(() => allExpenses.value.reduce((s, e) => s + e.amount, 0))
const totalFixed    = computed(() => allExpenses.value.filter(e =>  e.isFixed).reduce((s, e) => s + e.amount, 0))
const totalVariable = computed(() => allExpenses.value.filter(e => !e.isFixed).reduce((s, e) => s + e.amount, 0))

function deleteExpense(e) {
  if (e.isFixed) return
  if (confirm('Eliminare questa spesa?')) store.deleteVariableExpense(e.id)
}

function openEdit(e) {
  if (e.isFixed) return
  editingExpense.value = { ...e }
}

function accountColor(id) {
  return store.accounts.find(a => a.id === id)?.color ?? '#6B7280'
}
function accountName(id) {
  return store.accounts.find(a => a.id === id)?.name ?? '—'
}
</script>

<template>
  <div class="expense-table-wrap">

    <!-- Mini summary -->
    <div class="exp-summary" v-if="allExpenses.length">
      <div class="exp-summary__item">
        <span class="exp-summary__label">Totale</span>
        <span class="exp-summary__val">{{ fmt(total) }}</span>
      </div>
      <div class="exp-summary__sep"></div>
      <div class="exp-summary__item" v-if="props.filter !== 'variabili'">
        <span class="exp-summary__dot" style="background:#6B7280"></span>
        <span class="exp-summary__label">Fisse</span>
        <span class="exp-summary__val">{{ fmt(totalFixed) }}</span>
      </div>
      <div class="exp-summary__item" v-if="props.filter !== 'fisse'">
        <span class="exp-summary__dot" style="background:var(--primary)"></span>
        <span class="exp-summary__label">Variabili</span>
        <span class="exp-summary__val">{{ fmt(totalVariable) }}</span>
      </div>
    </div>

    <!-- Table -->
    <div class="card table-card">
      <div class="table-scroll">
        <table class="exp-table">
          <thead>
            <tr>
              <th>Data</th>
              <th>Conto</th>
              <th>Categoria</th>
              <th>Descrizione</th>
              <th>Tipo</th>
              <th class="col-amt">Importo</th>
              <th class="col-actions"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="e in allExpenses"
              :key="e.id"
              :class="['exp-row', e.isFixed ? 'exp-row--fixed' : 'exp-row--variable']"
            >
              <!-- Data -->
              <td class="col-date">
                <div class="date-pill">
                  <span class="date-day">{{ fmtDate(e.date).split('/')[0] }}</span>
                  <span class="date-mon">{{ fmtDate(e.date).split('/')[1] }}/{{ fmtDate(e.date).split('/')[2] }}</span>
                </div>
              </td>

              <!-- Conto -->
              <td>
                <span class="acct-badge" :style="{ '--c': accountColor(e.accountId) }">
                  <span class="acct-dot"></span>
                  {{ accountName(e.accountId) }}
                </span>
              </td>

              <!-- Categoria -->
              <td>
                <span class="cat-chip" :style="{ background: CATEGORY_COLORS[e.category] + '18', color: CATEGORY_COLORS[e.category] }">
                  <span class="cat-chip-dot" :style="{ background: CATEGORY_COLORS[e.category] }"></span>
                  {{ e.category }}
                </span>
              </td>

              <!-- Descrizione -->
              <td class="col-name">
                <span class="exp-name">{{ e.name }}</span>
                <span v-if="e.isFixed" class="badge-fixed">fisso</span>
              </td>

              <!-- Tipo -->
              <td>
                <span class="tag" :class="'tag-' + e.type">{{ e.type }}</span>
              </td>

              <!-- Importo -->
              <td class="col-amt">
                <span class="exp-amount" :class="e.isFixed ? 'amt-fixed' : 'amt-var'">{{ fmt(e.amount) }}</span>
              </td>

              <!-- Azioni -->
              <td class="col-actions">
                <div v-if="!e.isFixed" class="row-actions">
                  <button class="btn-icon" @click="openEdit(e)" title="Modifica">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button class="btn-icon danger" @click="deleteExpense(e)" title="Elimina">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6l-1 14H6L5 6"/>
                      <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                    </svg>
                  </button>
                </div>
                <div v-else class="fixed-lock" title="Spesa fissa — modifica in Impostazioni">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="11" rx="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Empty -->
      <div v-if="!allExpenses.length" class="empty-state">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
        </svg>
        <p>Nessuna spesa trovata per questo mese</p>
      </div>

      <!-- Footer totale -->
      <div v-if="allExpenses.length" class="table-footer">
        <span class="footer-count">{{ allExpenses.length }} voci</span>
        <span class="footer-total">{{ fmt(total) }}</span>
      </div>
    </div>

    <EditModal v-if="editingExpense" :expense="editingExpense" @close="editingExpense = null" />
  </div>
</template>

<style scoped>
.expense-table-wrap { display: flex; flex-direction: column; gap: 12px; }

/* Summary bar */
.exp-summary {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  flex-wrap: wrap;
}
.exp-summary__item { display: flex; align-items: center; gap: 6px; }
.exp-summary__label { font-size: 12px; color: var(--muted); }
.exp-summary__val { font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
.exp-summary__dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.exp-summary__sep { width: 1px; height: 18px; background: var(--border); }

/* Card + scroll */
.table-card { overflow: hidden; }
.table-scroll { overflow-x: auto; }

/* Table */
.exp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.exp-table thead th {
  padding: 10px 14px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
  background: var(--surface2);
}
.exp-table tbody tr {
  border-bottom: 1px solid var(--border);
  transition: background .12s;
}
.exp-table tbody tr:last-child { border-bottom: none; }
.exp-table tbody tr:hover { background: var(--surface2); }
.exp-table td { padding: 10px 14px; vertical-align: middle; }

/* Fixed row subtle tint */
.exp-row--fixed td { opacity: .85; }

/* Date pill */
.date-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--surface2);
  border: 1px solid var(--border);
  line-height: 1;
}
.date-day { font-size: 14px; font-weight: 700; }
.date-mon { font-size: 9px; color: var(--muted); font-weight: 500; }

/* Account badge */
.acct-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 99px;
  background: color-mix(in srgb, var(--c) 14%, transparent);
  color: var(--c);
}
.acct-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--c);
  flex-shrink: 0;
}

/* Category chip */
.cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
}
.cat-chip-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

/* Name */
.col-name { max-width: 200px; }
.exp-name {
  display: inline;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 150px;
  vertical-align: middle;
}
.badge-fixed {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .04em;
  text-transform: uppercase;
  background: #6B728020;
  color: var(--muted);
  vertical-align: middle;
}

/* Amount */
.col-amt { text-align: right; white-space: nowrap; }
.exp-amount { font-weight: 700; font-variant-numeric: tabular-nums; font-size: 14px; }
.amt-fixed { color: var(--muted); }
.amt-var   { color: var(--text); }

/* Actions */
.col-actions { width: 60px; text-align: right; }
.row-actions { display: flex; gap: 4px; justify-content: flex-end; }
.fixed-lock { color: var(--muted); opacity: .5; display: flex; justify-content: flex-end; }

/* Footer */
.table-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 700;
  border-top: 2px solid var(--border);
  background: var(--surface2);
}
.footer-count { color: var(--muted); font-weight: 500; }
.footer-total { font-size: 16px; font-variant-numeric: tabular-nums; }
</style>
