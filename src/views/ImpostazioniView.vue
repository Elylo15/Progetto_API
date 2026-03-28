<script setup>
import { ref, reactive, computed } from 'vue'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()

// ── Conti ──
const accountsForm = ref(store.accounts.map(a => ({ ...a })))
const accountsSaved = ref(false)
function saveAccounts() {
  store.updateAccounts(accountsForm.value.map(a => ({
    ...a, salary: parseFloat(a.salary) || 0, balance: parseFloat(a.balance) || 0,
  })))
  accountsSaved.value = true
  setTimeout(() => accountsSaved.value = false, 2000)
}

// ── Risparmio ──
const savingsTransferForm = ref(store.monthlySavingsTransfer)
const savingsSaved = ref(false)
function saveSavingsTransfer() {
  store.updateMonthlySavingsTransfer(parseFloat(savingsTransferForm.value) || 0)
  savingsSaved.value = true
  setTimeout(() => savingsSaved.value = false, 2000)
}

// ── Spese fisse ──
const editingFixed = ref(null)
function startEditFixed(e) { editingFixed.value = { ...e } }
function saveEditFixed() {
  if (!editingFixed.value) return
  store.updateFixedExpense(editingFixed.value.id, {
    accountId:  editingFixed.value.accountId,
    category:   editingFixed.value.category,
    name:       editingFixed.value.name,
    amount:     parseFloat(editingFixed.value.amount) || 0,
    type:       editingFixed.value.type,
    dayOfMonth: parseInt(editingFixed.value.dayOfMonth) || 1,
  })
  editingFixed.value = null
}
function cancelEditFixed() { editingFixed.value = null }
function deleteFixed(id) {
  if (confirm('Eliminare questa spesa fissa?')) store.deleteFixedExpense(id)
}

// ── Aggiungi spesa fissa ──
const newFixed = reactive({ accountId: store.accounts[0]?.id || '', category: '', name: '', amount: '', type: 'personale', dayOfMonth: 1 })
const fixedError = ref('')
const fixedAdded = ref(false)
function addFixed() {
  fixedError.value = ''
  if (!newFixed.accountId)   { fixedError.value = 'Seleziona un conto.'; return }
  if (!newFixed.category)    { fixedError.value = 'Seleziona una categoria.'; return }
  if (!newFixed.name.trim()) { fixedError.value = 'Inserisci una descrizione.'; return }
  const amt = parseFloat(newFixed.amount)
  if (!amt || amt <= 0)      { fixedError.value = 'Importo non valido.'; return }
  const day = parseInt(newFixed.dayOfMonth)
  if (!day || day < 1 || day > 31) { fixedError.value = 'Giorno non valido (1-31).'; return }
  store.addFixedExpense({ accountId: newFixed.accountId, category: newFixed.category, name: newFixed.name, amount: amt, type: newFixed.type, dayOfMonth: day })
  newFixed.name = ''; newFixed.amount = ''; newFixed.category = ''; newFixed.dayOfMonth = 1
  fixedAdded.value = true
  setTimeout(() => fixedAdded.value = false, 1800)
}

// ── Budget categorie ──
const budgetsForm = ref(Object.fromEntries(CATEGORIES.map(c => [c, store.categoryBudgets[c] || ''])))
const budgetsSaved = ref(false)
function saveBudgets() {
  store.updateCategoryBudgets(Object.fromEntries(CATEGORIES.map(c => [c, parseFloat(budgetsForm.value[c]) || 0])))
  budgetsSaved.value = true
  setTimeout(() => budgetsSaved.value = false, 2000)
}

// Fisse ordinate per conto poi giorno
const fixedSorted = computed(() =>
  store.fixedExpenses.slice().sort((a, b) => {
    if (a.accountId !== b.accountId) return a.accountId.localeCompare(b.accountId)
    return (a.dayOfMonth ?? 1) - (b.dayOfMonth ?? 1)
  })
)

function accountColor(id) { return store.accounts.find(a => a.id === id)?.color ?? '#6B7280' }
function accountName(id)  { return store.accounts.find(a => a.id === id)?.name ?? '—' }
</script>

<template>
  <div>

    <!-- ══ Conti bancari ══ -->
    <section class="section">
      <div class="settings-header">
        <div>
          <div class="settings-title">Conti bancari</div>
          <div class="settings-sub">Aggiorna il saldo reale prelevandolo dalla tua app bancaria</div>
        </div>
        <button class="btn btn-primary btn-sm" :class="{ 'btn--success': accountsSaved }" @click="saveAccounts">
          <svg v-if="!accountsSaved" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {{ accountsSaved ? 'Salvato!' : 'Salva' }}
        </button>
      </div>

      <div class="accounts-grid">
        <div v-for="acc in accountsForm" :key="acc.id" class="account-card card" :style="{ '--acc-color': acc.color }">
          <div class="account-card__header">
            <input class="acc-color-picker" v-model="acc.color" type="color" :title="'Colore ' + acc.name" />
            <span class="account-card__name">{{ acc.name }}</span>
            <span class="account-card__type">{{ acc.isSavings ? 'Risparmio' : 'Principale' }}</span>
          </div>
          <div class="account-card__body">
            <div class="set-field acc-field--name">
              <label class="set-label">Nome conto</label>
              <input class="set-input" v-model="acc.name" type="text" />
            </div>
            <div class="set-field">
              <label class="set-label">Saldo attuale (€)</label>
              <input class="set-input set-input--num" v-model="acc.balance" type="number" min="0" step="0.01" />
            </div>
            <div class="set-field">
              <label class="set-label">Stipendio (€)</label>
              <input class="set-input set-input--num" v-model="acc.salary" type="number" min="0" step="0.01" placeholder="0" />
            </div>
            <div class="set-field acc-field--tipo">
              <label class="set-label">Tipo conto</label>
              <div class="type-toggle">
                <button type="button" class="type-btn" :class="{ active: !acc.isSavings }" @click="acc.isSavings = false">Principale</button>
                <button type="button" class="type-btn" :class="{ active: acc.isSavings }" @click="acc.isSavings = true">Risparmio</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ══ Risparmio mensile ══ -->
    <section class="section">
      <div class="settings-header">
        <div>
          <div class="settings-title">Obiettivo risparmio mensile</div>
          <div class="settings-sub">Importo trasferito su {{ store.savingsAccount?.name }} ogni mese</div>
        </div>
        <button class="btn btn-primary btn-sm" :class="{ 'btn--success': savingsSaved }" @click="saveSavingsTransfer">
          <svg v-if="!savingsSaved" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {{ savingsSaved ? 'Salvato!' : 'Salva' }}
        </button>
      </div>

      <div class="card card-pad savings-card">
        <div class="savings-card__input-row">
          <div class="set-field" style="max-width: 220px;">
            <label class="set-label">Trasferimento mensile (€)</label>
            <input class="set-input set-input--num set-input--lg" v-model="savingsTransferForm" type="number" min="0" step="0.01" placeholder="300" />
          </div>
          <div class="savings-preview">
            <div class="savings-preview__item">
              <div class="savings-preview__label">Stipendio INTESA</div>
              <div class="savings-preview__val">{{ fmt(store.intesaSalary) }}</div>
            </div>
            <span class="savings-preview__op">−</span>
            <div class="savings-preview__item">
              <div class="savings-preview__label">Spese fisse</div>
              <div class="savings-preview__val">{{ fmt(store.intesaFixedTotal) }}</div>
            </div>
            <span class="savings-preview__op">−</span>
            <div class="savings-preview__item">
              <div class="savings-preview__label">Risparmio</div>
              <div class="savings-preview__val">{{ fmt(parseFloat(savingsTransferForm) || 0) }}</div>
            </div>
            <span class="savings-preview__op">=</span>
            <div class="savings-preview__item savings-preview__item--result">
              <div class="savings-preview__label">Disponibile/mese</div>
              <div class="savings-preview__val" :style="{ color: (store.intesaSalary - store.intesaFixedTotal - (parseFloat(savingsTransferForm)||0)) >= 0 ? 'var(--success)' : 'var(--danger)' }">
                {{ fmt(store.intesaSalary - store.intesaFixedTotal - (parseFloat(savingsTransferForm) || 0)) }}
              </div>
            </div>
          </div>
        </div>
        <div class="savings-chip">
          {{ fmt(store.budgetGiornaliero) }} / giorno disponibili su {{ store.daysInMonth }} giorni
        </div>
      </div>
    </section>

    <!-- ══ Spese fisse ══ -->
    <section class="section">
      <div class="settings-header">
        <div>
          <div class="settings-title">Spese fisse mensili</div>
          <div class="settings-sub">Addebiti ricorrenti — modificabili singolarmente</div>
        </div>
        <div class="settings-header__total">
          Totale: <strong>{{ fmt(store.fixedExpenses.reduce((s,e) => s + e.amount, 0)) }}</strong>
        </div>
      </div>

      <div class="card">
        <div class="table-scroll">
          <table class="set-table">
            <thead>
              <tr>
                <th>Giorno</th>
                <th>Conto</th>
                <th>Categoria</th>
                <th>Descrizione</th>
                <th>Tipo</th>
                <th class="col-r">Importo</th>
                <th class="col-actions"></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="e in fixedSorted" :key="e.id">

                <!-- Riga in modifica -->
                <tr v-if="editingFixed?.id === e.id" class="row-editing">
                  <td><input v-model.number="editingFixed.dayOfMonth" type="number" min="1" max="31" class="ie" style="width:52px" /></td>
                  <td>
                    <select v-model="editingFixed.accountId" class="ie">
                      <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
                    </select>
                  </td>
                  <td>
                    <select v-model="editingFixed.category" class="ie">
                      <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
                    </select>
                  </td>
                  <td><input v-model="editingFixed.name" type="text" class="ie" /></td>
                  <td>
                    <select v-model="editingFixed.type" class="ie">
                      <option value="personale">personale</option>
                      <option value="lavoro">lavoro</option>
                    </select>
                  </td>
                  <td><input v-model.number="editingFixed.amount" type="number" min="0" step="0.01" class="ie" style="width:90px; text-align:right" /></td>
                  <td>
                    <div class="row-actions">
                      <button class="btn btn-primary btn-sm" @click="saveEditFixed">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      </button>
                      <button class="btn btn-ghost btn-sm" @click="cancelEditFixed">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>

                <!-- Riga normale -->
                <tr v-else class="row-normal">
                  <td>
                    <span class="day-pill">{{ e.dayOfMonth ?? 1 }}</span>
                  </td>
                  <td>
                    <span class="acct-badge" :style="{ '--c': accountColor(e.accountId) }">
                      <span class="acct-dot"></span>{{ accountName(e.accountId) }}
                    </span>
                  </td>
                  <td>
                    <span class="cat-chip" :style="{ background: CATEGORY_COLORS[e.category] + '18', color: CATEGORY_COLORS[e.category] }">
                      <span class="cat-dot2" :style="{ background: CATEGORY_COLORS[e.category] }"></span>
                      {{ e.category }}
                    </span>
                  </td>
                  <td class="col-name">{{ e.name }}</td>
                  <td><span class="tag" :class="'tag-' + e.type">{{ e.type }}</span></td>
                  <td class="col-r amount">{{ fmt(e.amount) }}</td>
                  <td>
                    <div class="row-actions">
                      <button class="btn-icon" @click="startEditFixed(e)" title="Modifica">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                      <button class="btn-icon danger" @click="deleteFixed(e.id)" title="Elimina">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                          <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>

              </template>
            </tbody>
          </table>
        </div>

        <!-- Aggiungi spesa fissa -->
        <div class="add-fixed-panel">
          <div class="add-fixed-panel__title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nuova spesa fissa
          </div>
          <div class="add-fixed-grid">
            <div class="set-field af-giorno">
              <label class="set-label">Giorno</label>
              <input class="set-input set-input--num" v-model.number="newFixed.dayOfMonth" type="number" min="1" max="31" placeholder="1" />
            </div>
            <div class="set-field af-conto">
              <label class="set-label">Conto</label>
              <select class="set-input" v-model="newFixed.accountId">
                <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
              </select>
            </div>
            <div class="set-field af-categoria">
              <label class="set-label">Categoria</label>
              <select class="set-input" v-model="newFixed.category">
                <option value="">Seleziona…</option>
                <option v-for="cat in CATEGORIES" :key="cat">{{ cat }}</option>
              </select>
            </div>
            <div class="set-field af-desc">
              <label class="set-label">Descrizione</label>
              <input class="set-input" v-model="newFixed.name" type="text" placeholder="Es. Abbonamento palestra" />
            </div>
            <div class="set-field af-importo">
              <label class="set-label">Importo (€)</label>
              <input class="set-input set-input--num" v-model="newFixed.amount" type="number" min="0.01" step="0.01" placeholder="0.00" />
            </div>
            <div class="set-field af-tipo">
              <label class="set-label">Tipo</label>
              <div class="type-toggle">
                <button type="button" class="type-btn" :class="{ active: newFixed.type === 'personale' }" @click="newFixed.type = 'personale'">Personale</button>
                <button type="button" class="type-btn" :class="{ active: newFixed.type === 'lavoro' }" @click="newFixed.type = 'lavoro'">Lavoro</button>
              </div>
            </div>
            <div class="set-field af-submit">
              <button class="btn btn-primary" :class="{ 'btn--success': fixedAdded }" @click="addFixed">
                <svg v-if="!fixedAdded" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                {{ fixedAdded ? 'Aggiunto!' : 'Aggiungi' }}
              </button>
            </div>
          </div>
          <div v-if="fixedError" class="field-error">{{ fixedError }}</div>
        </div>
      </div>
    </section>

    <!-- ══ Budget categorie ══ -->
    <section class="section">
      <div class="settings-header">
        <div>
          <div class="settings-title">Budget mensile per categoria</div>
          <div class="settings-sub">Lascia 0 per le categorie senza limite</div>
        </div>
        <button class="btn btn-primary btn-sm" :class="{ 'btn--success': budgetsSaved }" @click="saveBudgets">
          <svg v-if="!budgetsSaved" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {{ budgetsSaved ? 'Salvato!' : 'Salva budget' }}
        </button>
      </div>

      <div class="card">
        <div v-for="cat in CATEGORIES" :key="cat" class="budget-row">
          <span class="budget-row__cat">
            <span class="budget-row__dot" :style="{ background: CATEGORY_COLORS[cat] }"></span>
            {{ cat }}
          </span>
          <span class="budget-row__spent">
            <span class="budget-row__spent-label">Speso</span>
            <span class="budget-row__spent-val">{{ fmt(store.totalByCategory[cat] || 0) }}</span>
          </span>
          <div class="budget-row__input-wrap">
            <span class="budget-row__euro">€</span>
            <input
              class="budget-row__input"
              v-model="budgetsForm[cat]"
              type="number" min="0" step="1" placeholder="—"
            />
          </div>
        </div>
      </div>
    </section>

  </div>
</template>

<style scoped>
/* ── Settings header ── */
.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.settings-title { font-size: 16px; font-weight: 700; }
.settings-sub   { font-size: 12px; color: var(--muted); margin-top: 2px; }
.settings-header__total { font-size: 13px; color: var(--muted); }
.settings-header__total strong { color: var(--text); }

/* ── Account cards ── */
.accounts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
@media (max-width: 700px) { .accounts-grid { grid-template-columns: 1fr; } }
.account-card { overflow: hidden; }
.account-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  border-bottom: 1px solid var(--border);
  border-top: 3px solid var(--acc-color);
}
.acc-color-picker {
  width: 28px; height: 28px;
  border-radius: 50%;
  border: 2px solid var(--border);
  padding: 2px;
  cursor: pointer;
  background: none;
  flex-shrink: 0;
}
.account-card__name { font-size: 14px; font-weight: 700; flex: 1; }
.account-card__type { font-size: 11px; color: var(--muted); background: var(--surface); padding: 2px 8px; border-radius: 99px; border: 1px solid var(--border); }
.account-card__body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  padding: 20px 24px;
}
.acc-field--name { grid-column: 1 / -1; }
.acc-field--tipo { grid-column: 1 / -1; }

/* ── Form fields ── */
.set-field { display: flex; flex-direction: column; gap: 5px; }
.set-field--grow { flex: 1; }
.set-field--submit { justify-content: flex-end; }
.set-label {
  font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .06em; color: var(--muted);
}
.set-input {
  height: 36px; padding: 0 10px;
  border: 1px solid var(--border); border-radius: 7px;
  background: var(--surface2); color: var(--text);
  font-size: 13px; font-weight: 500; outline: none;
  transition: border-color .15s, box-shadow .15s;
  box-sizing: border-box;
}
.set-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 14%, transparent); }
.set-input--num  { font-variant-numeric: tabular-nums; }
.set-input--lg   { height: 44px; font-size: 18px; font-weight: 700; }
.set-input--color { padding: 2px 4px; cursor: pointer; }

/* ── Type toggle ── */
.type-toggle { display: flex; height: 36px; border: 1px solid var(--border); border-radius: 7px; overflow: hidden; }
.type-btn { flex: 1; border: none; background: var(--surface2); color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer; transition: all .12s; }
.type-btn:first-child { border-right: 1px solid var(--border); }
.type-btn.active { background: var(--primary); color: #fff; }

/* ── Savings card ── */
.savings-card { }
.savings-card__input-row { display: flex; align-items: flex-end; gap: 24px; flex-wrap: wrap; }
.savings-preview {
  display: flex; align-items: center; gap: 10px; flex: 1;
  padding: 12px 16px; background: var(--surface2); border-radius: 8px;
  border: 1px solid var(--border); flex-wrap: wrap;
}
.savings-preview__item { display: flex; flex-direction: column; gap: 2px; }
.savings-preview__label { font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; }
.savings-preview__val { font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
.savings-preview__item--result .savings-preview__val { font-size: 20px; }
.savings-preview__op { font-size: 18px; color: var(--muted); font-weight: 300; }
.savings-chip {
  display: inline-block; margin-top: 12px; padding: 5px 14px;
  background: color-mix(in srgb, var(--primary) 12%, transparent);
  color: var(--primary); border-radius: 99px; font-size: 12px; font-weight: 600;
}

/* ── Fixed expenses table ── */
.table-scroll { overflow-x: auto; }
.set-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.set-table thead th {
  padding: 10px 14px; text-align: left;
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em;
  color: var(--muted); border-bottom: 1px solid var(--border);
  background: var(--surface2); white-space: nowrap;
}
.set-table tbody tr { border-bottom: 1px solid var(--border); transition: background .1s; }
.set-table tbody tr:last-child { border-bottom: none; }
.set-table td { padding: 9px 14px; vertical-align: middle; }
.row-normal:hover { background: var(--surface2); }
.row-editing td   { background: color-mix(in srgb, var(--primary) 6%, var(--surface)); }
.col-r { text-align: right; }
.col-name { max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row-actions { display: flex; gap: 4px; justify-content: flex-end; }

/* Day pill */
.day-pill {
  display: inline-flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; border-radius: 8px;
  background: var(--surface2); border: 1px solid var(--border);
  font-size: 13px; font-weight: 700;
}

/* Account badge */
.acct-badge {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 12px; font-weight: 600; padding: 3px 8px; border-radius: 99px;
  background: color-mix(in srgb, var(--c) 14%, transparent); color: var(--c);
}
.acct-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c); flex-shrink: 0; }

/* Category chip */
.cat-chip { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 500; padding: 3px 8px; border-radius: 6px; white-space: nowrap; }
.cat-dot2 { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

/* Inline edit */
.ie {
  height: 30px; padding: 0 7px; width: 100%;
  border: 1px solid var(--primary); border-radius: 6px;
  background: var(--surface); color: var(--text);
  font-size: 13px; outline: none; box-sizing: border-box;
}

/* Add fixed panel */
.add-fixed-panel {
  padding: 16px 20px;
  border-top: 2px dashed var(--border);
  background: var(--surface2);
}
.add-fixed-panel__title {
  display: flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 700; text-transform: uppercase;
  letter-spacing: .06em; color: var(--muted); margin-bottom: 12px;
}
.add-fixed-grid {
  display: grid;
  grid-template-columns: 70px 110px 160px 1fr 120px 180px auto;
  gap: 10px;
  align-items: end;
}
.af-submit { display: flex; align-items: flex-end; }
.af-submit .btn { white-space: nowrap; }
@media (max-width: 1000px) {
  .add-fixed-grid {
    grid-template-columns: 70px 110px 1fr 1fr;
  }
  .af-desc   { grid-column: 1 / -1; }
  .af-tipo   { grid-column: 1 / 3; }
  .af-submit { grid-column: 3 / 5; justify-content: flex-end; }
}

/* ── Budget rows ── */
.budget-row {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 20px; border-bottom: 1px solid var(--border);
  transition: background .1s;
}
.budget-row:last-child { border-bottom: none; }
.budget-row:hover { background: var(--surface2); }
.budget-row__cat {
  display: flex; align-items: center; gap: 8px;
  font-size: 13px; font-weight: 600; flex: 1;
}
.budget-row__dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.budget-row__spent { display: flex; align-items: center; gap: 6px; margin-right: 8px; }
.budget-row__spent-label { font-size: 11px; color: var(--muted); }
.budget-row__spent-val { font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; min-width: 60px; text-align: right; }
.budget-row__input-wrap { display: flex; align-items: center; gap: 4px; }
.budget-row__euro { font-size: 13px; color: var(--muted); }
.budget-row__input {
  width: 100px; height: 34px; padding: 0 10px;
  border: 1px solid var(--border); border-radius: 7px;
  background: var(--surface); color: var(--text);
  font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums;
  text-align: right; outline: none; transition: border-color .15s, box-shadow .15s;
  box-sizing: border-box;
}
.budget-row__input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 14%, transparent); }

/* ── Success button ── */
.btn--success { background: var(--success) !important; }
</style>
