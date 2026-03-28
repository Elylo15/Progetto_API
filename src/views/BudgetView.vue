<script setup>
import { computed } from 'vue'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()

// Categorie arricchite
const items = computed(() =>
  CATEGORIES.map(cat => {
    const budget = store.categoryBudgets[cat] || 0
    const actual = store.totalByCategory[cat]  || 0
    const pct    = budget > 0 ? Math.min((actual / budget) * 100, 100) : (actual > 0 ? 100 : 0)
    const over   = budget > 0 && actual > budget
    const near   = budget > 0 && !over && (actual / budget) > 0.8
    return { cat, budget, actual, pct, over, near }
  })
)

// Solo categorie con budget impostato
const budgeted    = computed(() => items.value.filter(i => i.budget > 0))
// Categorie senza budget ma con spese
const unbudgeted  = computed(() => items.value.filter(i => i.budget === 0 && i.actual > 0))
// Categorie vuote (nessun budget, nessuna spesa)
const empty       = computed(() => items.value.filter(i => i.budget === 0 && i.actual === 0))

// Riepilogo corretto: solo sulle categorie con budget
const totalBudget  = computed(() => budgeted.value.reduce((s, i) => s + i.budget, 0))
const totalSpent   = computed(() => budgeted.value.reduce((s, i) => s + i.actual, 0))
const totalLeft    = computed(() => totalBudget.value - totalSpent.value)
const overallPct   = computed(() => totalBudget.value > 0 ? Math.min((totalSpent.value / totalBudget.value) * 100, 100) : 0)

function barColor(item) {
  if (item.over)  return 'var(--danger)'
  if (item.near)  return 'var(--warning)'
  return CATEGORY_COLORS[item.cat]
}
</script>

<template>
  <div>

    <!-- Riepilogo in cima -->
    <section class="section">
      <div class="summary-strip card card-pad">
        <div class="summary-strip__main">
          <div class="summary-strip__label">Budget mensile impostato</div>
          <div class="summary-strip__amount">{{ fmt(totalBudget) }}</div>
          <div v-if="budgeted.length === 0" class="summary-strip__hint">
            Vai in <RouterLink to="/impostazioni" style="color:var(--primary)">Impostazioni</RouterLink> per impostare i budget per categoria.
          </div>
        </div>
        <div class="summary-strip__stats" v-if="budgeted.length > 0">
          <div class="stat-box">
            <div class="stat-box__label">Speso</div>
            <div class="stat-box__val" :style="{ color: totalSpent > totalBudget ? 'var(--danger)' : 'var(--text)' }">
              {{ fmt(totalSpent) }}
            </div>
          </div>
          <div class="stat-sep"></div>
          <div class="stat-box">
            <div class="stat-box__label">Rimanente</div>
            <div class="stat-box__val" :style="{ color: totalLeft >= 0 ? 'var(--success)' : 'var(--danger)' }">
              {{ fmt(totalLeft) }}
            </div>
          </div>
          <div class="stat-sep"></div>
          <div class="stat-box">
            <div class="stat-box__label">Utilizzo</div>
            <div class="stat-box__val" :style="{ color: overallPct > 100 ? 'var(--danger)' : overallPct > 80 ? 'var(--warning)' : 'var(--success)' }">
              {{ Math.round(overallPct) }}%
            </div>
          </div>
        </div>
        <!-- Barra globale -->
        <div v-if="budgeted.length > 0" class="summary-strip__bar-wrap">
          <div class="summary-strip__bar">
            <div
              class="summary-strip__bar-fill"
              :style="{
                width: overallPct + '%',
                background: overallPct > 100 ? 'var(--danger)' : overallPct > 80 ? 'var(--warning)' : 'var(--success)'
              }"
            ></div>
          </div>
          <span class="summary-strip__bar-label">{{ Math.round(overallPct) }}% del budget usato</span>
        </div>
      </div>
    </section>

    <!-- Categorie con budget -->
    <section v-if="budgeted.length > 0" class="section">
      <div class="section-title">Categorie con budget</div>
      <div class="budget-grid">
        <div v-for="item in budgeted" :key="item.cat" class="budget-card card card-pad" :class="{ 'budget-card--over': item.over, 'budget-card--near': item.near }">

          <div class="bc-head">
            <span class="bc-cat">
              <span class="bc-dot" :style="{ background: CATEGORY_COLORS[item.cat] }"></span>
              {{ item.cat }}
            </span>
            <span v-if="item.over" class="badge-status badge-danger">Sforato</span>
            <span v-else-if="item.near" class="badge-status badge-warning">Attenzione</span>
            <span v-else class="badge-status badge-ok">OK</span>
          </div>

          <!-- Cifre -->
          <div class="bc-amounts">
            <span class="bc-actual" :style="{ color: item.over ? 'var(--danger)' : 'var(--text)' }">{{ fmt(item.actual) }}</span>
            <span class="bc-sep">/</span>
            <span class="bc-budget">{{ fmt(item.budget) }}</span>
          </div>

          <!-- Barra -->
          <div class="bc-bar-wrap">
            <div class="bc-bar">
              <div class="bc-bar-fill" :style="{ width: item.pct + '%', background: barColor(item) }"></div>
            </div>
            <span class="bc-pct">{{ Math.round(item.pct) }}%</span>
          </div>

          <!-- Rimanente -->
          <div class="bc-left">
            <span v-if="item.over" style="color: var(--danger)">− {{ fmt(item.actual - item.budget) }} oltre il limite</span>
            <span v-else style="color: var(--muted)">{{ fmt(item.budget - item.actual) }} rimanenti</span>
          </div>

        </div>
      </div>
    </section>

    <!-- Spese senza budget -->
    <section v-if="unbudgeted.length > 0" class="section">
      <div class="section-title">
        Spese senza budget
        <span class="section-hint">— queste categorie hanno uscite ma nessun limite impostato</span>
      </div>
      <div class="card">
        <table class="unb-table">
          <thead>
            <tr>
              <th>Categoria</th>
              <th style="text-align:right">Speso questo mese</th>
              <th style="text-align:right">Budget</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in unbudgeted" :key="item.cat">
              <td>
                <span class="bc-cat">
                  <span class="bc-dot" :style="{ background: CATEGORY_COLORS[item.cat] }"></span>
                  {{ item.cat }}
                </span>
              </td>
              <td style="text-align:right; font-weight:700; font-variant-numeric:tabular-nums;">
                {{ fmt(item.actual) }}
              </td>
              <td style="text-align:right;">
                <RouterLink to="/impostazioni" class="set-budget-link">+ imposta</RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Categorie inattive (no spese, no budget) in basso compatte -->
    <section v-if="empty.length > 0" class="section">
      <div class="section-title">Categorie non utilizzate</div>
      <div class="inactive-list">
        <span v-for="item in empty" :key="item.cat" class="inactive-chip">
          <span class="bc-dot" :style="{ background: CATEGORY_COLORS[item.cat] }"></span>
          {{ item.cat }}
        </span>
      </div>
    </section>

  </div>
</template>

<style scoped>
/* ── Summary strip ── */
.summary-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: center;
}
.summary-strip__main { min-width: 180px; }
.summary-strip__label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; color: var(--muted); margin-bottom: 4px; }
.summary-strip__amount { font-size: 36px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
.summary-strip__hint { font-size: 12px; color: var(--muted); margin-top: 6px; }

.summary-strip__stats { display: flex; align-items: center; gap: 0; flex: 1; }
.stat-box { flex: 1; padding: 0 20px; }
.stat-box__label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; margin-bottom: 4px; }
.stat-box__val { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
.stat-sep { width: 1px; height: 40px; background: var(--border); }

.summary-strip__bar-wrap { width: 100%; display: flex; align-items: center; gap: 10px; }
.summary-strip__bar { flex: 1; height: 8px; background: var(--surface2); border-radius: 99px; overflow: hidden; }
.summary-strip__bar-fill { height: 100%; border-radius: 99px; transition: width .4s ease; }
.summary-strip__bar-label { font-size: 12px; color: var(--muted); white-space: nowrap; }

/* ── Budget grid ── */
.budget-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
}

.budget-card {
  border-left: 3px solid var(--border);
  transition: box-shadow .15s;
}
.budget-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,.15); }
.budget-card--over { border-left-color: var(--danger); }
.budget-card--near { border-left-color: var(--warning); }

.bc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.bc-cat { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
.bc-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

.badge-status {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .05em;
  padding: 2px 7px;
  border-radius: 99px;
}
.badge-ok     { background: #ECFDF5; color: #065F46; }
.badge-danger { background: #FEF2F2; color: var(--danger); }
.badge-warning{ background: #FFFBEB; color: #92400E; }
[data-theme="dark"] .badge-ok     { background: #064E3B; color: #6EE7B7; }
[data-theme="dark"] .badge-danger { background: #3F1212; color: #FCA5A5; }
[data-theme="dark"] .badge-warning{ background: #3F2E06; color: #FCD34D; }

.bc-amounts { display: flex; align-items: baseline; gap: 4px; margin-bottom: 10px; }
.bc-actual  { font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; }
.bc-sep     { font-size: 14px; color: var(--muted); }
.bc-budget  { font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }

.bc-bar-wrap { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.bc-bar { flex: 1; height: 6px; background: var(--surface2); border-radius: 99px; overflow: hidden; }
.bc-bar-fill { height: 100%; border-radius: 99px; transition: width .4s ease; }
.bc-pct { font-size: 11px; color: var(--muted); font-weight: 600; min-width: 28px; text-align: right; }

.bc-left { font-size: 12px; }

/* ── Unbudgeted table ── */
.unb-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.unb-table th {
  padding: 10px 16px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .06em;
  color: var(--muted);
  border-bottom: 1px solid var(--border);
  text-align: left;
  background: var(--surface2);
}
.unb-table td { padding: 10px 16px; border-bottom: 1px solid var(--border); }
.unb-table tr:last-child td { border-bottom: none; }
.set-budget-link { color: var(--primary); font-size: 12px; font-weight: 600; text-decoration: none; }
.set-budget-link:hover { text-decoration: underline; }

/* ── Section hint ── */
.section-hint { font-size: 12px; color: var(--muted); font-weight: 400; }

/* ── Inactive chips ── */
.inactive-list { display: flex; flex-wrap: wrap; gap: 8px; }
.inactive-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 99px;
  border: 1px solid var(--border);
  font-size: 12px;
  color: var(--muted);
  background: var(--surface);
}
</style>
