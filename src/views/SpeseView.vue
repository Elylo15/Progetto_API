<script setup>
import { ref, computed } from 'vue'
import ExpenseForm from '@/components/ExpenseForm.vue'
import ExpenseTable from '@/components/ExpenseTable.vue'
import { useFinancesStore } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()
const filter     = ref('tutte')    // 'tutte' | 'variabili' | 'fisse'
const typeFilter = ref('tutte')    // 'tutte' | 'lavoro' | 'personale'
const showForm   = ref(true)
</script>

<template>
  <div>

    <!-- Form toggle header -->
    <section class="section">
      <div class="form-header">
        <div>
          <div class="page-title">Spese del mese</div>
          <div class="page-sub">Registra le spese variabili — le fisse si aggiornano da Impostazioni</div>
        </div>
        <button class="btn btn-primary btn-sm" @click="showForm = !showForm">
          <svg v-if="!showForm" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          {{ showForm ? 'Chiudi' : '+ Aggiungi spesa' }}
        </button>
      </div>

      <!-- Collapsible form -->
      <div v-if="showForm" class="form-panel">
        <ExpenseForm />
      </div>
    </section>

    <!-- Filters + table -->
    <section class="section">
      <div class="toolbar">
        <div class="toolbar__left">
          <div class="filter-tabs">
            <button
              v-for="opt in [{ v:'tutte', l:'Tutte' }, { v:'fisse', l:'Fisse' }, { v:'variabili', l:'Variabili' }]"
              :key="opt.v"
              class="filter-tab"
              :class="{ active: filter === opt.v }"
              @click="filter = opt.v"
            >{{ opt.l }}</button>
          </div>
        </div>
        <div class="toolbar__right">
          <select v-model="typeFilter" class="filter-select">
            <option value="tutte">Tutti i tipi</option>
            <option value="lavoro">Lavoro</option>
            <option value="personale">Personale</option>
          </select>
        </div>
      </div>

      <div style="margin-top: 12px;">
        <ExpenseTable :filter="filter" :typeFilter="typeFilter" />
      </div>
    </section>

  </div>
</template>

<style scoped>
.form-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.page-title { font-size: 18px; font-weight: 700; }
.page-sub   { font-size: 12px; color: var(--muted); margin-top: 2px; }

.form-panel { animation: slideDown .15s ease; }
@keyframes slideDown {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Toolbar */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.toolbar__left { display: flex; align-items: center; gap: 10px; }
.toolbar__right { display: flex; align-items: center; gap: 8px; }

/* Filter tabs */
.filter-tabs {
  display: flex;
  background: var(--surface2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 3px;
  gap: 2px;
}
.filter-tab {
  padding: 5px 14px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  border: none;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition: all .12s;
}
.filter-tab:hover { color: var(--text); }
.filter-tab.active {
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 4px rgba(0,0,0,.12);
}

.filter-select {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  outline: none;
}
.filter-select:focus { border-color: var(--primary); }
</style>
