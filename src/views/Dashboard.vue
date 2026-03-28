<script setup>
import { computed } from 'vue'
import { useFinancesStore } from '@/stores/finances'
import { fmt, formatYM } from '@/utils/formatters'
import DonutChart from '@/components/DonutChart.vue'
import BarChart from '@/components/BarChart.vue'

const store = useFinancesStore()

// Account balance cards
const accountCards = computed(() =>
  store.accounts.map(acc => ({
    ...acc,
    remaining: store.balanceAfterExpenses[acc.id] ?? 0,
  }))
)

const savingsPct = computed(() => {
  // use totalSalary as 100% reference
  if (store.totalSalary <= 0) return 0
  return Math.max(0, Math.min(100, (store.estimatedSavings / store.totalSalary) * 100))
})

const savingsColor = computed(() => {
  if (store.estimatedSavings < 0) return 'var(--danger)'
  if (savingsPct.value < 15) return 'var(--warning)'
  return 'var(--success)'
})
</script>

<template>
  <div>
    <!-- ── Summary Cards ── -->
    <section class="section">
      <div class="grid-auto">
        <!-- Account cards -->
        <div v-for="acc in accountCards" :key="acc.id" class="card card-pad account-card">
          <div class="account-card__header">
            <span class="account-dot" :style="{ background: acc.color }"></span>
            <span class="account-name">{{ acc.name }}</span>
            <span v-if="acc.salary > 0" class="tag tag-lavoro" style="margin-left:auto">
              stipendio {{ fmt(acc.salary) }}
            </span>
          </div>
          <div class="account-balance">{{ fmt(acc.balance) }}</div>
          <div class="account-sub">
            Saldo attuale
          </div>
          <div class="divider"></div>
          <div class="account-remaining" :class="acc.remaining >= 0 ? 'amount-pos' : 'amount-neg'">
            {{ fmt(acc.remaining) }}
          </div>
          <div class="account-sub">Dopo spese + stipendio</div>
        </div>

        <!-- Total expenses -->
        <div class="card card-pad">
          <div class="summary-icon summary-icon--red">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
          </div>
          <div class="summary-label">Spese totali</div>
          <div class="summary-value">{{ fmt(store.totalExpenses) }}</div>
          <div class="summary-sub">
            Fisse {{ fmt(store.totalFixedExpenses) }} + Variabili {{ fmt(store.totalVariableExpenses) }}
          </div>
          <div style="margin-top: 12px; display: flex; gap: 8px; font-size: 12px;">
            <span class="tag tag-lavoro">Lavoro {{ fmt(store.expensesByType.lavoro) }}</span>
            <span class="tag tag-personale">Personale {{ fmt(store.expensesByType.personale) }}</span>
          </div>
        </div>

        <!-- Savings -->
        <div class="card card-pad">
          <div class="summary-icon summary-icon--green">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
            </svg>
          </div>
          <div class="summary-label">Risparmio stimato</div>
          <div class="summary-value" :style="{ color: savingsColor }">
            {{ fmt(store.estimatedSavings) }}
          </div>
          <div class="summary-sub">Stipendio {{ fmt(store.totalSalary) }} − Spese</div>
          <div class="progress-track" style="margin-top: 12px;">
            <div
              class="progress-fill"
              :style="{ width: savingsPct + '%', background: savingsColor }"
            ></div>
          </div>
          <div style="font-size: 12px; color: var(--muted); margin-top: 5px; text-align: right;">
            {{ Math.round(savingsPct) }}% dello stipendio
          </div>
        </div>
      </div>
    </section>

    <!-- ── Charts ── -->
    <section class="section">
      <div class="grid-2">
        <div class="card card-pad">
          <div class="section-title">Distribuzione spese</div>
          <DonutChart />
        </div>
        <div class="card card-pad">
          <div class="section-title">Budget vs Effettivo</div>
          <BarChart />
        </div>
      </div>
    </section>

    <!-- ── Quick recap ── -->
    <section class="section">
      <div class="section-title">Riepilogo spese fisse del mese</div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Conto</th>
                <th>Categoria</th>
                <th>Descrizione</th>
                <th>Tipo</th>
                <th style="text-align:right">Importo</th>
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
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="!store.fixedExpenses.length" class="empty-state">
          <p>Nessuna spesa fissa configurata. <RouterLink to="/impostazioni">Vai alle impostazioni</RouterLink></p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.account-card { }
.account-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.account-dot {
  width: 10px; height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}
.account-name { font-weight: 600; font-size: 14px; }
.account-balance {
  font-size: 28px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.account-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
.account-remaining { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; }

.summary-icon {
  width: 38px; height: 38px;
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 12px;
}
.summary-icon--red   { background: #FEF2F2; color: var(--danger); }
.summary-icon--green { background: #ECFDF5; color: var(--success); }
[data-theme="dark"] .summary-icon--red   { background: #3F1212; }
[data-theme="dark"] .summary-icon--green { background: #064E3B; }

.summary-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin-bottom: 4px; }
.summary-value { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; margin-bottom: 4px; }
.summary-sub   { font-size: 12px; color: var(--muted); }
</style>
