<script setup>
import { ref } from 'vue'
import ExpenseForm from '@/components/ExpenseForm.vue'
import ExpenseTable from '@/components/ExpenseTable.vue'
import { useFinancesStore } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

const store = useFinancesStore()
const filter = ref('tutte') // 'tutte' | 'variabili' | 'fisse'
const typeFilter = ref('tutte') // 'tutte' | 'lavoro' | 'personale'
</script>

<template>
  <div>
    <!-- Add expense -->
    <section class="section">
      <div class="section-title">Aggiungi spesa variabile</div>
      <ExpenseForm />
    </section>

    <!-- Filters + table -->
    <section class="section">
      <div class="table-toolbar">
        <div class="section-title" style="margin-bottom:0">Tutte le spese del mese</div>
        <div class="filter-group">
          <select v-model="filter" class="filter-select">
            <option value="tutte">Tutte</option>
            <option value="variabili">Solo variabili</option>
            <option value="fisse">Solo fisse</option>
          </select>
          <select v-model="typeFilter" class="filter-select">
            <option value="tutte">Tutti i tipi</option>
            <option value="lavoro">Lavoro</option>
            <option value="personale">Personale</option>
          </select>
        </div>
      </div>
      <div style="margin-top: 14px;">
        <ExpenseTable :filter="filter" :typeFilter="typeFilter" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.filter-group { display: flex; gap: 8px; }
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
