<script setup>
import { ref, reactive } from 'vue'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()

// ── Accounts form ──
const accountsForm = ref(store.accounts.map(a => ({ ...a })))

function saveAccounts() {
  store.updateAccounts(accountsForm.value.map(a => ({
    ...a,
    salary:  parseFloat(a.salary)  || 0,
    balance: parseFloat(a.balance) || 0,
  })))
  accountsSaved.value = true
  setTimeout(() => accountsSaved.value = false, 2000)
}
const accountsSaved = ref(false)

// ── Budgets form ──
const budgetsForm = ref(Object.fromEntries(CATEGORIES.map(c => [c, store.categoryBudgets[c] || ''])))

function saveBudgets() {
  const budgets = Object.fromEntries(
    CATEGORIES.map(c => [c, parseFloat(budgetsForm.value[c]) || 0])
  )
  store.updateCategoryBudgets(budgets)
  budgetsSaved.value = true
  setTimeout(() => budgetsSaved.value = false, 2000)
}
const budgetsSaved = ref(false)

// ── Fixed expenses ──
const newFixed = reactive({
  accountId: store.accounts[0]?.id || '',
  category:  '',
  name:      '',
  amount:    '',
  type:      'personale',
})
const fixedError = ref('')

function addFixed() {
  fixedError.value = ''
  if (!newFixed.accountId) { fixedError.value = 'Seleziona un conto.'; return }
  if (!newFixed.category)  { fixedError.value = 'Seleziona una categoria.'; return }
  if (!newFixed.name)      { fixedError.value = 'Inserisci una descrizione.'; return }
  const amt = parseFloat(newFixed.amount)
  if (!amt || amt <= 0)    { fixedError.value = 'Importo non valido.'; return }

  store.addFixedExpense({
    accountId: newFixed.accountId,
    category:  newFixed.category,
    name:      newFixed.name,
    amount:    amt,
    type:      newFixed.type,
  })
  newFixed.name   = ''
  newFixed.amount = ''
  newFixed.category = ''
}

function deleteFixed(id) {
  if (confirm('Eliminare questa spesa fissa?')) {
    store.deleteFixedExpense(id)
  }
}
</script>

<template>
  <div>
    <!-- ── Conti ── -->
    <section class="section">
      <div class="section-title">Conti bancari</div>
      <div class="card card-pad">
        <div v-for="(acc, i) in accountsForm" :key="acc.id" class="account-form-row">
          <div class="account-form-dot" :style="{ background: acc.color }"></div>
          <div class="field" style="flex:1; min-width:100px;">
            <label>Nome conto</label>
            <input v-model="acc.name" type="text" placeholder="Es. INTESA" />
          </div>
          <div class="field" style="min-width: 130px;">
            <label>Saldo attuale (€)</label>
            <input v-model="acc.balance" type="number" min="0" step="0.01" placeholder="0,00" />
          </div>
          <div class="field" style="min-width: 130px;">
            <label>Stipendio mensile (€)</label>
            <input v-model="acc.salary" type="number" min="0" step="0.01" placeholder="0,00" />
          </div>
          <div class="field" style="min-width: 100px;">
            <label>Colore</label>
            <input v-model="acc.color" type="color" style="height:38px; padding: 2px 4px;" />
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px; margin-top: 16px;">
          <button class="btn btn-primary btn-sm" @click="saveAccounts">Salva conti</button>
          <span v-if="accountsSaved" class="saved-ok">✓ Salvato!</span>
        </div>
      </div>
    </section>

    <!-- ── Spese fisse ── -->
    <section class="section">
      <div class="section-title">Spese fisse mensili</div>
      <div class="card card-pad">
        <!-- Existing fixed expenses -->
        <div class="table-wrap" style="margin-bottom: 20px;">
          <table>
            <thead>
              <tr>
                <th>Conto</th>
                <th>Categoria</th>
                <th>Descrizione</th>
                <th>Tipo</th>
                <th style="text-align:right">Importo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="e in store.fixedExpenses" :key="e.id">
                <td>
                  <span class="cat-badge">
                    <span class="cat-dot" :style="{ background: store.accounts.find(a => a.id === e.accountId)?.color }"></span>
                    {{ store.accounts.find(a => a.id === e.accountId)?.name }}
                  </span>
                </td>
                <td>{{ e.category }}</td>
                <td>{{ e.name }}</td>
                <td><span class="tag" :class="'tag-' + e.type">{{ e.type }}</span></td>
                <td style="text-align:right" class="amount">{{ fmt(e.amount) }}</td>
                <td>
                  <button class="btn-icon danger" @click="deleteFixed(e.id)" title="Elimina">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6l-1 14H6L5 6"/>
                      <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                    </svg>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Add new fixed expense -->
        <div class="divider"></div>
        <div class="section-title" style="font-size: 14px; margin-bottom: 12px;">Aggiungi spesa fissa</div>
        <div class="fixed-form">
          <div class="field">
            <label>Conto</label>
            <select v-model="newFixed.accountId">
              <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
            </select>
          </div>
          <div class="field">
            <label>Categoria</label>
            <select v-model="newFixed.category">
              <option value="">Seleziona…</option>
              <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>
          <div class="field" style="flex: 1; min-width: 140px;">
            <label>Descrizione</label>
            <input v-model="newFixed.name" type="text" placeholder="Es. Rata leasing" maxlength="60" />
          </div>
          <div class="field" style="min-width: 110px;">
            <label>Importo (€)</label>
            <input v-model="newFixed.amount" type="number" min="0.01" step="0.01" placeholder="0,00" />
          </div>
          <div class="field">
            <label>Tipo</label>
            <select v-model="newFixed.type">
              <option value="personale">Personale</option>
              <option value="lavoro">Lavoro</option>
            </select>
          </div>
          <button class="btn btn-primary" style="align-self: flex-end;" @click="addFixed">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Aggiungi
          </button>
        </div>
        <div v-if="fixedError" class="field-error">{{ fixedError }}</div>
      </div>
    </section>

    <!-- ── Budget per categoria ── -->
    <section class="section">
      <div class="section-title">Budget mensile per categoria</div>
      <div class="card card-pad">
        <div class="budgets-grid">
          <div v-for="cat in CATEGORIES" :key="cat" class="field">
            <label>
              <span class="cat-dot" :style="{ background: CATEGORY_COLORS[cat], width:'8px', height:'8px', borderRadius:'50%', display:'inline-block' }"></span>
              {{ cat }}
            </label>
            <input v-model="budgetsForm[cat]" type="number" min="0" step="0.01" placeholder="0" />
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px; margin-top: 16px;">
          <button class="btn btn-primary btn-sm" @click="saveBudgets">Salva budget</button>
          <span v-if="budgetsSaved" class="saved-ok">✓ Salvato!</span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.account-form-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 16px;
}
.account-form-row:last-of-type { border-bottom: none; margin-bottom: 0; }
.account-form-dot {
  width: 14px; height: 14px;
  border-radius: 50%;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.fixed-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}

.budgets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 14px;
}

.saved-ok { color: var(--success); font-size: 13px; font-weight: 500; }
</style>
