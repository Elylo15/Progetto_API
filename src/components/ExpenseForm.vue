<script setup>
import { reactive, ref } from 'vue'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { todayISO } from '@/utils/formatters'

const store = useFinancesStore()
const error = ref('')
const success = ref(false)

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
  if (!form.date)        { error.value = 'Inserisci la data.'; return }
  if (!form.accountId)   { error.value = 'Seleziona un conto.'; return }
  if (!form.category)    { error.value = 'Seleziona una categoria.'; return }
  if (!form.name.trim()) { error.value = 'Inserisci una descrizione.'; return }
  const amt = parseFloat(form.amount)
  if (!amt || amt <= 0)  { error.value = 'Importo non valido.'; return }

  store.addVariableExpense({
    date: form.date, accountId: form.accountId,
    category: form.category, name: form.name, amount: amt, type: form.type,
  })

  form.category = ''
  form.name     = ''
  form.amount   = ''
  form.date     = todayISO()

  success.value = true
  setTimeout(() => { success.value = false }, 1800)
}
</script>

<template>
  <div class="form-card card card-pad">

    <div class="form-grid">

      <!-- Data -->
      <div class="fld">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Data
        </label>
        <input class="fld-input" v-model="form.date" type="date" required />
      </div>

      <!-- Conto -->
      <div class="fld">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          Conto
        </label>
        <select class="fld-input" v-model="form.accountId">
          <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
        </select>
      </div>

      <!-- Categoria -->
      <div class="fld">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
          Categoria
        </label>
        <select class="fld-input" v-model="form.category" required>
          <option value="">Seleziona…</option>
          <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
        </select>
      </div>

      <!-- Descrizione (wide) -->
      <div class="fld fld--wide">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/></svg>
          Descrizione
        </label>
        <input class="fld-input" v-model="form.name" type="text" maxlength="80" placeholder="Es. Pranzo al bar" />
      </div>

      <!-- Importo -->
      <div class="fld fld--amount">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
          Importo (€)
        </label>
        <input class="fld-input fld-input--amount" v-model="form.amount" type="number" min="0.01" step="0.01" placeholder="0.00" required />
      </div>

      <!-- Tipo toggle -->
      <div class="fld">
        <label class="fld-label">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><circle cx="12" cy="12" r="2"/></svg>
          Tipo
        </label>
        <div class="type-toggle">
          <button type="button" class="type-btn" :class="{ active: form.type === 'personale' }" @click="form.type = 'personale'">Personale</button>
          <button type="button" class="type-btn" :class="{ active: form.type === 'lavoro' }" @click="form.type = 'lavoro'">Lavoro</button>
        </div>
      </div>

    </div>

    <!-- Error / Submit row -->
    <div class="form-footer">
      <span v-if="error" class="field-error" style="flex:1">{{ error }}</span>
      <span v-else style="flex:1"></span>
      <button type="button" class="btn btn-primary" :class="{ 'btn--success': success }" @click="submit">
        <svg v-if="!success" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        {{ success ? 'Aggiunto!' : 'Aggiungi spesa' }}
      </button>
    </div>

  </div>
</template>

<style scoped>
.form-card { padding: 20px 24px; }

.form-grid {
  display: grid;
  grid-template-columns: 130px 120px 160px 1fr 120px 160px;
  gap: 12px;
  align-items: end;
}
@media (max-width: 1100px) {
  .form-grid { grid-template-columns: 1fr 1fr 1fr; }
  .fld--wide  { grid-column: 1 / -1; }
}
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr 1fr; }
  .fld--wide  { grid-column: 1 / -1; }
  .fld--amount { grid-column: 1 / -1; }
}

.fld { display: flex; flex-direction: column; gap: 6px; }

.fld-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--muted);
}

.fld-input {
  height: 38px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface2);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  outline: none;
  transition: border-color .15s, box-shadow .15s;
  width: 100%;
  box-sizing: border-box;
}
.fld-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 15%, transparent);
}
.fld-input--amount {
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* Tipo toggle */
.type-toggle {
  display: flex;
  height: 38px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}
.type-btn {
  flex: 1;
  border: none;
  background: var(--surface2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all .12s;
}
.type-btn:first-child { border-right: 1px solid var(--border); }
.type-btn.active {
  background: var(--primary);
  color: #fff;
}

/* Footer */
.form-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

/* Success state */
.btn--success {
  background: var(--success) !important;
}
</style>
