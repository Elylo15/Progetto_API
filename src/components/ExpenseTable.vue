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

const allExpenses = computed(() => {
  const fixed = store.fixedExpenses.map(e => ({
    ...e,
    isFixed: true,
    date: store.currentMonth + '-01',
  }))
  const variable = store.monthVariableExpenses.map(e => ({ ...e, isFixed: false }))

  let list = []
  if (props.filter === 'fisse')     list = fixed
  else if (props.filter === 'variabili') list = variable
  else list = [...fixed, ...variable]

  if (props.typeFilter !== 'tutte') {
    list = list.filter(e => e.type === props.typeFilter)
  }

  return list.slice().sort((a, b) => b.date.localeCompare(a.date))
})

const total = computed(() => allExpenses.value.reduce((s, e) => s + e.amount, 0))

function deleteExpense(e) {
  if (e.isFixed) return
  if (confirm('Eliminare questa spesa?')) {
    store.deleteVariableExpense(e.id)
  }
}

function openEdit(e) {
  if (e.isFixed) return
  editingExpense.value = { ...e }
}

function accountName(id) {
  return store.accounts.find(a => a.id === id)?.name ?? '—'
}
function accountColor(id) {
  return store.accounts.find(a => a.id === id)?.color ?? '#6B7280'
}
</script>

<template>
  <div class="card">
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Conto</th>
            <th>Categoria</th>
            <th>Descrizione</th>
            <th>Tipo</th>
            <th style="text-align:right">Importo</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in allExpenses" :key="e.id" :class="{ 'row-fixed': e.isFixed }">
            <td>{{ fmtDate(e.date) }}</td>
            <td>
              <span class="cat-badge">
                <span class="cat-dot" :style="{ background: accountColor(e.accountId) }"></span>
                {{ accountName(e.accountId) }}
              </span>
            </td>
            <td>
              <span class="cat-badge">
                <span class="cat-dot" :style="{ background: CATEGORY_COLORS[e.category] }"></span>
                {{ e.category }}
              </span>
            </td>
            <td class="td-name">
              {{ e.name }}
              <span v-if="e.isFixed" class="tag tag-fisso" style="margin-left: 4px;">fisso</span>
            </td>
            <td><span class="tag" :class="'tag-' + e.type">{{ e.type }}</span></td>
            <td style="text-align:right" class="amount">{{ fmt(e.amount) }}</td>
            <td>
              <div v-if="!e.isFixed" style="display: flex; gap: 4px;">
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
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty state -->
    <div v-if="!allExpenses.length" class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <path d="M2 10h20"/>
      </svg>
      <p>Nessuna spesa trovata per questo mese</p>
    </div>

    <!-- Total row -->
    <div v-if="allExpenses.length" class="table-total">
      <span>Totale ({{ allExpenses.length }} voci)</span>
      <span class="amount">{{ fmt(total) }}</span>
    </div>

    <!-- Edit modal -->
    <EditModal
      v-if="editingExpense"
      :expense="editingExpense"
      @close="editingExpense = null"
    />
  </div>
</template>

<style scoped>
.row-fixed td { opacity: .8; }
.td-name { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.table-total {
  display: flex;
  justify-content: space-between;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 600;
  border-top: 2px solid var(--border);
  background: var(--surface2);
}
</style>
