<script setup>
import { computed } from 'vue'
import { useFinancesStore, CATEGORY_COLORS } from '@/stores/finances'
import { fmt, formatYM, shiftYM } from '@/utils/formatters'
import DonutChart from '@/components/DonutChart.vue'
import BarChart from '@/components/BarChart.vue'

const store = useFinancesStore()

// Calcola il giorno di addebito effettivo (spostato al lunedì se cade nel weekend)
function bankingDay(expense) {
  const [y, m] = store.currentMonth.split('-').map(Number)
  const maxDay  = new Date(y, m, 0).getDate()
  const d = new Date(y, m - 1, Math.min(expense.dayOfMonth ?? 1, maxDay))
  const dow = d.getDay()
  if (dow === 6) d.setDate(d.getDate() + 2)
  if (dow === 0) d.setDate(d.getDate() + 1)
  return d.getDate()
}

const DAYS_IT = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato']

// Etichetta arrivo stipendio (es. "venerdì 31 marzo" se spostato, altrimenti "1 aprile")
const salaryArrivalLabel = computed(() => {
  const d = store.salaryArrivalDate
  if (!d) return ''
  const day   = d.getDate()
  const dow   = DAYS_IT[d.getDay()]
  const month = d.toLocaleString('it-IT', { month: 'long' })
  return `${dow} ${day} ${month}`
})

// True se lo stipendio arriva in anticipo (cade nel mese precedente)
const salaryShifted = computed(() => {
  const d = store.salaryArrivalDate
  if (!d) return false
  const [, m] = store.currentMonth.split('-').map(Number)
  return d.getMonth() + 1 !== m
})

// Percentuale budget giornaliero usata
const budgetGiornalieroUsatoPct = computed(() => {
  if (store.budgetGiornaliero <= 0) return 100
  const usatoOggi = store.intesaVariableTotal / store.daysInMonth
  return Math.min(100, (usatoOggi / store.budgetGiornaliero) * 100)
})

// Disponibile rimanente in %
const disponibilePct = computed(() => {
  if (store.disponibile <= 0) return 0
  return Math.max(0, Math.min(100, (store.disponibileRimanente / store.disponibile) * 100))
})

function disponibileColor(val) {
  if (val < 0)  return 'var(--danger)'
  if (val < store.disponibile * 0.2) return 'var(--warning)'
  return 'var(--success)'
}

// Pronostico
const pron = computed(() => store.pronosticoRisparmio)
const prevMonthLabel = computed(() =>
  pron.value ? formatYM(pron.value.prevYM) : ''
)
</script>

<template>
  <div>

    <!-- ════════════════════════════════════════════════════
         SEZIONE 1 — INTESA situazione attuale
    ════════════════════════════════════════════════════ -->
    <section class="section">
      <div class="section-title">
        <span class="account-badge" :style="{ background: store.mainAccount?.color + '22', color: store.mainAccount?.color }">
          ● {{ store.mainAccount?.name }}
        </span>
        — Situazione attuale
      </div>

      <!-- Saldo in evidenza -->
      <div class="saldo-hero card card-pad">
        <div class="saldo-hero__left">
          <div class="saldo-hero__label">SALDO ATTUALE</div>
          <div class="saldo-hero__value" :class="store.saldoCalcolato >= 0 ? 'saldo-pos' : 'saldo-neg'">
            {{ fmt(store.saldoCalcolato) }}
          </div>
          <div class="saldo-hero__note">calcolato automaticamente dalle spese registrate</div>
        </div>
        <div class="saldo-hero__right">
          <div class="saldo-breakdown">
            <div class="saldo-breakdown__row">
              <span>Saldo reale (da banca)</span>
              <span>{{ fmt(store.mainAccount?.balance ?? 0) }}</span>
            </div>
            <div class="saldo-breakdown__row saldo-breakdown__row--out" v-if="store.intesaVariableTotal > 0">
              <span>− Spese variabili registrate</span>
              <span>{{ fmt(store.intesaVariableTotal) }}</span>
            </div>
            <div class="saldo-breakdown__row saldo-breakdown__row--in" v-if="store.intesaIncomeTotal > 0">
              <span>＋ Entrate extra registrate</span>
              <span>{{ fmt(store.intesaIncomeTotal) }}</span>
            </div>
            <div class="saldo-breakdown__divider"></div>
            <!-- Spese fisse in arrivo -->
            <div v-for="e in store.intesaFixedUpcoming" :key="e.id" class="saldo-breakdown__row saldo-breakdown__row--upcoming">
              <span>
                ⏳ {{ e.name }}
                (gg.{{ bankingDay(e) }}<template v-if="bankingDay(e) !== e.dayOfMonth"> — spostato da gg.{{ e.dayOfMonth }}</template>)
              </span>
              <span>− {{ fmt(e.amount) }}</span>
            </div>
            <div class="saldo-breakdown__row saldo-breakdown__row--result">
              <span>= Saldo previsto fine mese</span>
              <span :style="{ color: store.saldoPrevistoFineMese >= 0 ? 'var(--success)' : 'var(--danger)' }">
                {{ fmt(store.saldoPrevistoFineMese) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Pianificazione + Calendario affiancati -->
      <div class="side-by-side" style="margin-top: 14px;">

        <!-- Pianificazione compatta -->
        <div class="card card-pad next-month-compact">
          <div class="flow-title">Prossimo mese</div>
          <div class="next-compact-row">
            <span class="next-compact-label">＋ Stipendio</span>
            <span class="next-compact-val val-in">{{ fmt(store.intesaSalary) }}</span>
          </div>
          <div class="salary-arrival" :class="salaryShifted ? 'salary-arrival--shifted' : ''">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {{ salaryShifted ? 'arriva venerdì ' : 'arriva ' }}{{ salaryArrivalLabel }}
          </div>
          <div class="next-compact-row">
            <span class="next-compact-label">－ Spese fisse</span>
            <span class="next-compact-val">{{ fmt(store.intesaFixedTotal) }}</span>
          </div>
          <div class="next-compact-row">
            <span class="next-compact-label">－ Da mettere da parte</span>
            <span class="next-compact-val">{{ fmt(store.monthlySavingsTransfer) }}</span>
          </div>
          <div class="next-compact-result">
            <span>Puoi spendere</span>
            <span :style="{ color: store.disponibile >= 0 ? 'var(--success)' : 'var(--danger)' }">{{ fmt(store.disponibile) }}</span>
          </div>
          <div style="margin-top:6px; text-align:right;">
            <span class="daily-chip">{{ fmt(store.budgetGiornaliero) }} / giorno</span>
          </div>
        </div>

        <!-- Calendario spese fisse — memo compatto -->
        <div class="card card-pad" style="flex:1; min-width:0;">
          <div class="flow-title">Memo uscite fisse</div>
          <div class="cal-mini">
            <div v-for="e in store.fixedExpensesSortedByDay" :key="e.id" class="cal-mini-item" :title="e.name + ' — ' + fmt(e.amount)">
              <span class="cal-mini-day" :style="{ background: CATEGORY_COLORS[e.category] + '20', color: CATEGORY_COLORS[e.category] }">{{ e.dayOfMonth ?? 1 }}</span>
              <span class="cal-mini-name">{{ e.name }}</span>
              <span class="cal-mini-amt" :style="{ color: CATEGORY_COLORS[e.category] }">{{ fmt(e.amount) }}</span>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- ════════════════════════════════════════════════════
         SEZIONE 3 — REVOLUT (risparmio) + Pronostico
    ════════════════════════════════════════════════════ -->
    <section class="section">

      <!-- REVOLUT saldo hero -->
      <div class="section-title">
        <span class="account-badge" :style="{ background: store.savingsAccount?.color + '22', color: store.savingsAccount?.color }">
          ● {{ store.savingsAccount?.name }}
        </span>
        — Conto risparmio
      </div>

      <div class="saldo-hero card card-pad revolut-hero">
        <div class="saldo-hero__left">
          <div class="saldo-hero__label">SALDO ATTUALE</div>
          <div class="saldo-hero__value" :style="{ color: store.savingsAccount?.color }">
            {{ fmt(store.saldoCalcolatoRevolut) }}
          </div>
          <div class="saldo-hero__note">calcolato automaticamente dalle spese registrate</div>
          <!-- Crescita mese -->
          <div class="revolut-growth" style="margin-top: 14px;">
            <span class="revolut-growth__label">Crescita questo mese</span>
            <span class="revolut-growth__val" :style="{ color: store.revolutSavingsGrowth >= 0 ? 'var(--success)' : 'var(--danger)' }">
              {{ store.revolutSavingsGrowth >= 0 ? '+' : '' }}{{ fmt(store.revolutSavingsGrowth) }}
            </span>
          </div>
        </div>
        <div class="saldo-hero__right">
          <div class="saldo-breakdown">
            <div class="saldo-breakdown__row">
              <span>Saldo reale (da banca)</span>
              <span>{{ fmt(store.savingsAccount?.balance ?? 0) }}</span>
            </div>
            <div class="saldo-breakdown__row saldo-breakdown__row--out" v-if="store.revolutVariableTotal > 0">
              <span>− Spese variabili registrate</span>
              <span>{{ fmt(store.revolutVariableTotal) }}</span>
            </div>
            <div class="saldo-breakdown__divider"></div>
            <!-- Spese fisse in arrivo -->
            <div v-for="e in store.revolutFixedUpcoming" :key="e.id" class="saldo-breakdown__row saldo-breakdown__row--upcoming">
              <span>
                ⏳ {{ e.name }}
                (gg.{{ bankingDay(e) }}<template v-if="bankingDay(e) !== e.dayOfMonth"> — spostato da gg.{{ e.dayOfMonth }}</template>)
              </span>
              <span>− {{ fmt(e.amount) }}</span>
            </div>
            <div class="saldo-breakdown__row saldo-breakdown__row--result">
              <span>= Saldo previsto fine mese</span>
              <span :style="{ color: store.saldoPrevistoRevolut >= 0 ? 'var(--success)' : 'var(--danger)' }">
                {{ fmt(store.saldoPrevistoRevolut) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-top: 14px;">

        <!-- Crescita risparmio dettaglio -->
        <div class="card card-pad">
          <div class="flow-title">Dettaglio crescita mensile</div>
          <div class="flow-row flow-in">
            <span class="flow-label">＋ Trasferimento da INTESA</span>
            <span class="flow-value">{{ fmt(store.monthlySavingsTransfer) }}</span>
          </div>
          <div class="flow-row flow-out" v-if="store.revolutFixedTotal > 0">
            <span class="flow-label">－ Abbonamenti (fisse)</span>
            <span class="flow-value">{{ fmt(store.revolutFixedTotal) }}</span>
          </div>
          <div class="flow-row flow-out" v-if="store.revolutVariableTotal > 0">
            <span class="flow-label">－ Spese variabili</span>
            <span class="flow-value">{{ fmt(store.revolutVariableTotal) }}</span>
          </div>
          <div class="flow-divider"></div>
          <div class="flow-row flow-result">
            <span class="flow-label">= Crescita netta</span>
            <span class="flow-value" :style="{ color: store.revolutSavingsGrowth >= 0 ? 'var(--success)' : 'var(--danger)' }">
              {{ fmt(store.revolutSavingsGrowth) }}
            </span>
          </div>
          <!-- Lista spese fisse -->
          <div v-if="store.fixedExpenses.filter(e=>e.accountId === store.savingsAccount?.id).length" style="margin-top: 14px; border-top: 1px solid var(--border); padding-top: 12px;">
            <div class="cal-mini">
              <div v-for="e in store.fixedExpenses.filter(e=>e.accountId === store.savingsAccount?.id)" :key="e.id" class="cal-mini-item" :title="e.name + ' — ' + fmt(e.amount)">
                <span class="cal-mini-day" :style="{ background: CATEGORY_COLORS[e.category] + '20', color: CATEGORY_COLORS[e.category] }">{{ e.dayOfMonth ?? 1 }}</span>
                <span class="cal-mini-name">{{ e.name }}</span>
                <span class="cal-mini-amt" :style="{ color: CATEGORY_COLORS[e.category] }">{{ fmt(e.amount) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Pronostico risparmio -->
        <div>
          <div class="section-title">Pronostico risparmio</div>
          <div class="card card-pad">
            <div v-if="!pron?.hasData" class="empty-state" style="padding: 20px 0;">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
              </svg>
              <p style="margin-top: 8px;">Nessun dato per <strong>{{ prevMonthLabel }}</strong>.<br>Inizia a registrare le spese variabili per avere il pronostico.</p>
            </div>

            <div v-else>
              <div class="flow-title">Basato su {{ prevMonthLabel }}</div>
              <div class="flow-row">
                <span class="flow-label">Stipendio INTESA</span>
                <span class="flow-value">{{ fmt(store.mainAccount?.salary ?? 0) }}</span>
              </div>
              <div class="flow-row flow-out">
                <span class="flow-label">－ Spese fisse INTESA</span>
                <span class="flow-value">{{ fmt(store.intesaFixedTotal) }}</span>
              </div>
              <div class="flow-row flow-out">
                <span class="flow-label">－ Spese variabili (mese prec.)</span>
                <span class="flow-value">{{ fmt(pron.prevVariable) }}</span>
              </div>
              <div class="flow-divider"></div>
              <div class="flow-row flow-result">
                <span class="flow-label">= Puoi mettere da parte</span>
                <span class="flow-value" :style="{ color: pron.pronostico > 0 ? 'var(--success)' : 'var(--danger)' }">
                  {{ fmt(pron.pronostico) }}
                </span>
              </div>

              <div class="pron-compare" style="margin-top: 16px;">
                <div class="pron-box">
                  <div class="pron-label">Trasferimento attuale</div>
                  <div class="pron-val">{{ fmt(store.monthlySavingsTransfer) }}</div>
                </div>
                <div class="pron-arrow">→</div>
                <div class="pron-box" :class="pron.pronostico >= store.monthlySavingsTransfer ? 'pron-box--ok' : 'pron-box--warn'">
                  <div class="pron-label">Pronostico ottimale</div>
                  <div class="pron-val">{{ fmt(pron.pronostico) }}</div>
                </div>
              </div>

              <div
                v-if="pron.pronostico > store.monthlySavingsTransfer"
                class="pron-tip pron-tip--ok"
              >
                💡 Potresti aumentare il risparmio di <strong>{{ fmt(pron.pronostico - store.monthlySavingsTransfer) }}</strong>
              </div>
              <div
                v-else-if="pron.pronostico < store.monthlySavingsTransfer"
                class="pron-tip pron-tip--warn"
              >
                ⚠️ Il tuo trasferimento attuale supera il pronostico di <strong>{{ fmt(store.monthlySavingsTransfer - pron.pronostico) }}</strong>. Potrebbe essere troppo.
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- ════════════════════════════════════════════════════
         SEZIONE 4 — Grafici
    ════════════════════════════════════════════════════ -->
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

  </div>
</template>

<style scoped>
/* ── Side by side ── */
.side-by-side {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
@media (max-width: 800px) { .side-by-side { flex-direction: column; } }

/* ── Prossimo mese compatto ── */
.next-month-compact { width: 240px; flex-shrink: 0; }
@media (max-width: 800px) { .next-month-compact { width: 100%; } }
.next-compact-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 0;
  border-bottom: 1px solid var(--border);
  font-size: 13px;
}
.next-compact-label { color: var(--muted); }
.next-compact-val { font-weight: 600; font-variant-numeric: tabular-nums; }
.val-in { color: var(--success); }
.next-compact-result {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0 4px;
  font-size: 14px;
  font-weight: 700;
}

/* ── Saldo hero ── */
.saldo-hero {
  display: flex;
  gap: 28px;
  align-items: stretch;
  flex-wrap: wrap;
}
.saldo-hero__left {
  min-width: 200px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.saldo-hero__label {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
  letter-spacing: .08em;
  margin-bottom: 6px;
}
.saldo-hero__value {
  font-size: 44px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  margin-bottom: 8px;
}
.saldo-pos { color: var(--success); }
.saldo-neg { color: var(--danger); }
.saldo-hero__note {
  font-size: 11px;
  color: var(--muted);
}
.saldo-hero__right {
  flex: 1;
  min-width: 260px;
  border-left: 1px solid var(--border);
  padding-left: 24px;
  display: flex;
  align-items: center;
}
.saldo-breakdown { width: 100%; }
.saldo-breakdown__row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  padding: 4px 0;
  color: var(--muted);
}
.saldo-breakdown__row span:last-child { font-variant-numeric: tabular-nums; font-weight: 500; }
.saldo-breakdown__row--out span:last-child { color: var(--danger); }
.saldo-breakdown__row--in  span:last-child { color: var(--success); }
.saldo-breakdown__row--upcoming {
  color: var(--warning);
  font-size: 12px;
  gap: 8px;
}
.saldo-breakdown__row--upcoming span:last-child { color: var(--warning); white-space: nowrap; }
.saldo-breakdown__row--result {
  color: var(--text);
  font-weight: 700;
  font-size: 14px;
  margin-top: 4px;
}
.saldo-breakdown__divider {
  height: 1px;
  background: var(--border);
  margin: 6px 0;
}
@media (max-width: 640px) {
  .saldo-hero { flex-direction: column; }
  .saldo-hero__right { border-left: none; border-top: 1px solid var(--border); padding-left: 0; padding-top: 16px; }
  .saldo-hero__value { font-size: 36px; }
}

/* Account badge */
.account-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 99px;
  font-size: 13px;
  font-weight: 700;
  margin-right: 4px;
}

/* INTESA grid */
.intesa-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr;
  gap: 16px;
}
@media (max-width: 900px) { .intesa-grid { grid-template-columns: 1fr; } }

/* Flow card */
.flow-card { }
.flow-title { font-size: 11px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; margin-bottom: 14px; }
.flow-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 0;
  font-size: 14px;
}
.flow-in  .flow-value { color: var(--success); font-weight: 600; }
.flow-out .flow-value { color: var(--danger);  font-weight: 600; }
.flow-result { border-top: 1px solid var(--border); margin-top: 4px; padding-top: 10px; font-weight: 700; }
.flow-label { color: var(--muted); font-size: 13px; }
.flow-value { font-variant-numeric: tabular-nums; font-size: 14px; }
.flow-divider { height: 1px; background: var(--border); margin: 6px 0; }
.flow-daily { margin-top: 12px; display: flex; align-items: center; gap: 8px; }
.daily-chip {
  background: var(--primary);
  color: #fff;
  padding: 4px 12px;
  border-radius: 99px;
  font-size: 13px;
  font-weight: 700;
}
.daily-note { font-size: 12px; color: var(--muted); }

/* Salary arrival */
.salary-arrival {
  font-size: 11px;
  color: var(--muted);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 0 6px;
  border-bottom: 1px solid var(--border);
}
.salary-arrival--shifted {
  color: var(--warning);
  font-weight: 600;
}

/* Summary cards */
.summary-icon {
  width: 38px; height: 38px; border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 12px;
}
.summary-icon--red   { background: #FEF2F2; color: var(--danger); }
.summary-icon--green { background: #ECFDF5; color: var(--success); }
.summary-icon--blue  { background: #EFF6FF; color: var(--primary); }
[data-theme="dark"] .summary-icon--red   { background: #3F1212; }
[data-theme="dark"] .summary-icon--green { background: #064E3B; }
[data-theme="dark"] .summary-icon--blue  { background: #1E3A5F; }
.summary-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin-bottom: 4px; }
.summary-value { font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; margin-bottom: 4px; }
.summary-sub   { font-size: 12px; color: var(--muted); }

/* Calendar mini */
.cal-mini { display: flex; flex-direction: column; gap: 4px; }
.cal-mini-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border-radius: 6px;
  font-size: 12px;
}
.cal-mini-item:hover { background: var(--surface2); }
.cal-mini-day {
  width: 22px; height: 22px; border-radius: 5px;
  display: flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; flex-shrink: 0;
}
.cal-mini-name { flex: 1; color: var(--muted); }
.cal-mini-amt  { font-weight: 600; font-variant-numeric: tabular-nums; flex-shrink: 0; }

/* Revolut hero accent */
.revolut-hero { border-top: 3px solid #00B9F1; }

/* Revolut growth badge */
.revolut-growth {
  display: flex;
  align-items: center;
  gap: 8px;
}
.revolut-growth__label {
  font-size: 11px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: .06em;
}
.revolut-growth__val {
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* Pronostico */
.pron-compare {
  display: flex;
  align-items: center;
  gap: 12px;
}
.pron-box {
  flex: 1;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface2);
  text-align: center;
}
.pron-box--ok   { border-color: var(--success); background: #ECFDF5; }
.pron-box--warn { border-color: var(--warning); background: #FFFBEB; }
[data-theme="dark"] .pron-box--ok   { background: #064E3B; }
[data-theme="dark"] .pron-box--warn { background: #3F2E06; }
.pron-label { font-size: 11px; color: var(--muted); margin-bottom: 4px; }
.pron-val   { font-size: 18px; font-weight: 700; font-variant-numeric: tabular-nums; }
.pron-arrow { font-size: 20px; color: var(--muted); }
.pron-tip {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
}
.pron-tip--ok   { background: #ECFDF5; color: #065F46; border: 1px solid #6EE7B7; }
.pron-tip--warn { background: #FFFBEB; color: #92400E; border: 1px solid #FCD34D; }
[data-theme="dark"] .pron-tip--ok   { background: #064E3B; color: #6EE7B7; border-color: #065F46; }
[data-theme="dark"] .pron-tip--warn { background: #3F2E06; color: #FCD34D; border-color: #92400E; }
</style>
