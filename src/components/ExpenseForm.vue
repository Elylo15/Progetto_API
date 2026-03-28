<script setup>
import { reactive, ref, computed } from 'vue'
import { useFinancesStore, CATEGORIES } from '@/stores/finances'
import { todayISO } from '@/utils/formatters'

const store = useFinancesStore()
const error = ref('')

const form = reactive({
  date:      todayISO(),
  accountId: store.accounts[0]?.id || '',
  category:  '',
  name:      '',
  amount:    '',
  type:      'personale',
})

function submit() {
  error.value = ''
  if (!form.date)       { error.value = 'Inserisci la data.'; return }
  if (!form.accountId)  { error.value = 'Seleziona un conto.'; return }
  if (!form.category)   { error.value = 'Seleziona una categoria.'; return }
  if (!form.name.trim()) { error.value = 'Inserisci una descrizione.'; return }
  const amt = parseFloat(form.amount)
  if (!amt || amt <= 0) { error.value = 'Importo non valido.'; return }

  store.addVariableExpense({
    date:      form.date,
    accountId: form.accountId,
    category:  form.category,
    name:      form.name,
    amount:    amt,
    type:      form.type,
  })

  // reset partial fields
  form.category = ''
  form.name     = ''
  form.amount   = ''
  form.date     = todayISO()
}
</script>

<template>
  <div class="card card-pad">
    <form class="expense-form" @submit.prevent="submit" novalidate>
      <div class="field">
        <label>Data</label>
        <input v-model="form.date" type="date" required />
      </div>

      <div class="field">
        <label>Conto</label>
        <select v-model="form.accountId">
          <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">
            {{ acc.name }}
          </option>
        </select>
      </div>

      <div class="field">
        <label>Categoria</label>
        <select v-model="form.category" required>
          <option value="">Seleziona…</option>
          <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>

      <div class="field flex-grow">
        <label>Descrizione</label>
        <input v-model="form.name" type="text" maxlength="80" placeholder="Es. Pranzo al bar" />
      </div>

      <div class="field field--amount">
        <label>Importo (€)</label>
        <input v-model="form.amount" type="number" min="0.01" step="0.01" placeholder="0,00" required />
      </div>

      <div class="field">
        <label>Tipo</label>
        <select v-model="form.type">
          <option value="personale">Personale</option>
          <option value="lavoro">Lavoro</option>
        </select>
      </div>

      <button type="submit" class="btn btn-primary">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Aggiungi
      </button>
    </form>
    <div v-if="error" class="field-error">{{ error }}</div>
  </div>
</template>

<style scoped>
.expense-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}
.flex-grow { flex: 1; min-width: 150px; }
.field--amount { min-width: 110px; }
</style>
