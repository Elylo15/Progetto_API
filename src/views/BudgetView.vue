<script setup>
import { computed } from 'vue'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()

const items = computed(() =>
  CATEGORIES.map(cat => {
    const budget = store.categoryBudgets[cat] || 0
    const actual = store.totalByCategory[cat] || 0
    const pct    = budget > 0 ? Math.min((actual / budget) * 100, 100) : (actual > 0 ? 100 : 0)
    const over   = budget > 0 && actual > budget
    const near   = budget > 0 && actual / budget > 0.8 && !over
    return { cat, budget, actual, pct, over, near }
  })
)

function barColor(item) {
  if (item.over)  return 'var(--danger)'
  if (item.near)  return 'var(--warning)'
  return CATEGORY_COLORS[item.cat]
}
</script>

<template>
  <div>
    <section class="section">
      <div class="section-title">Andamento budget per categoria</div>
      <div class="grid-3">
        <div v-for="item in items" :key="item.cat" class="card card-pad budget-item">
          <div class="budget-head">
            <span class="cat-badge">
              <span class="cat-dot" :style="{ background: CATEGORY_COLORS[item.cat] }"></span>
              {{ item.cat }}
            </span>
            <span v-if="item.over" class="tag tag-danger">sforato</span>
            <span v-else-if="item.near" class="tag tag-warning">attenzione</span>
          </div>
          <div class="budget-amounts">
            <span :style="{ color: item.over ? 'var(--danger)' : 'var(--text)', fontWeight: 600 }">
              {{ fmt(item.actual) }}
            </span>
            <span style="color: var(--muted)">
              {{ item.budget > 0 ? ' / ' + fmt(item.budget) : ' (nessun budget)' }}
            </span>
          </div>
          <div class="progress-track" style="margin-top: 10px;">
            <div
              class="progress-fill"
              :style="{ width: item.pct + '%', background: barColor(item) }"
            ></div>
          </div>
          <div v-if="item.budget > 0" style="font-size: 11px; color: var(--muted); margin-top: 5px; text-align: right;">
            {{ Math.round(item.pct) }}%
          </div>
        </div>
      </div>
    </section>

    <!-- Summary -->
    <section class="section">
      <div class="card card-pad">
        <div class="section-title">Riepilogo budget</div>
        <div class="budget-summary-grid">
          <div class="budget-summary-item">
            <div class="budget-summary-label">Budget totale</div>
            <div class="budget-summary-value">
              {{ fmt(Object.values(store.categoryBudgets).reduce((a, b) => a + b, 0)) }}
            </div>
          </div>
          <div class="budget-summary-item">
            <div class="budget-summary-label">Speso</div>
            <div class="budget-summary-value" style="color: var(--danger)">
              {{ fmt(store.totalExpenses) }}
            </div>
          </div>
          <div class="budget-summary-item">
            <div class="budget-summary-label">Rimanente</div>
            <div
              class="budget-summary-value"
              :style="{ color: (Object.values(store.categoryBudgets).reduce((a,b)=>a+b,0) - store.totalExpenses) >= 0 ? 'var(--success)' : 'var(--danger)' }"
            >
              {{ fmt(Object.values(store.categoryBudgets).reduce((a, b) => a + b, 0) - store.totalExpenses) }}
            </div>
          </div>
        </div>
        <p style="font-size: 13px; color: var(--muted); margin-top: 12px;">
          Modifica i budget nelle
          <RouterLink to="/impostazioni" style="color: var(--primary)">Impostazioni</RouterLink>.
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.budget-item { }
.budget-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.budget-amounts { font-size: 14px; }

.tag-danger  { background: #FEF2F2; color: var(--danger); }
.tag-warning { background: #FFFBEB; color: var(--warning); }
[data-theme="dark"] .tag-danger  { background: #3F1212; }
[data-theme="dark"] .tag-warning { background: #3F2E06; }

.budget-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 20px;
}
.budget-summary-label { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
.budget-summary-value { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
