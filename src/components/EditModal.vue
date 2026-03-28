<script setup>
import { reactive, ref } from 'vue'
import { useFinancesStore, CATEGORIES } from '@/stores/finances'

const props = defineProps({
  expense: { type: Object, required: true }
})
const emit = defineEmits(['close'])

const store = useFinancesStore()
const error = ref('')

const form = reactive({
  date:      props.expense.date,
  accountId: props.expense.accountId,
  category:  props.expense.category,
  name:      props.expense.name,
  amount:    props.expense.amount,
  type:      props.expense.type,
})

function save() {
  error.value = ''
  const amt = parseFloat(form.amount)
  if (!form.date)       { error.value = 'Data obbligatoria.'; return }
  if (!form.category)   { error.value = 'Categoria obbligatoria.'; return }
  if (!form.name.trim()) { error.value = 'Descrizione obbligatoria.'; return }
  if (!amt || amt <= 0) { error.value = 'Importo non valido.'; return }

  store.updateVariableExpense(props.expense.id, {
    date:      form.date,
    accountId: form.accountId,
    category:  form.category,
    name:      form.name.trim(),
    amount:    amt,
    type:      form.type,
  })
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop" @click.self="emit('close')">
      <div class="modal-box">
        <div class="modal-title">Modifica spesa</div>

        <form @submit.prevent="save" novalidate>
          <div class="modal-fields">
            <div class="field">
              <label>Data</label>
              <input v-model="form.date" type="date" required />
            </div>

            <div class="field">
              <label>Conto</label>
              <select v-model="form.accountId">
                <option v-for="acc in store.accounts" :key="acc.id" :value="acc.id">{{ acc.name }}</option>
              </select>
            </div>

            <div class="field">
              <label>Categoria</label>
              <select v-model="form.category" required>
                <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>

            <div class="field">
              <label>Descrizione</label>
              <input v-model="form.name" type="text" maxlength="80" required />
            </div>

            <div class="field">
              <label>Importo (€)</label>
              <input v-model="form.amount" type="number" min="0.01" step="0.01" required />
            </div>

            <div class="field">
              <label>Tipo</label>
              <select v-model="form.type">
                <option value="personale">Personale</option>
                <option value="lavoro">Lavoro</option>
              </select>
            </div>
          </div>

          <div v-if="error" class="field-error" style="margin-bottom: 12px;">{{ error }}</div>

          <div class="modal-actions">
            <button type="button" class="btn btn-ghost btn-sm" @click="emit('close')">Annulla</button>
            <button type="submit" class="btn btn-primary btn-sm">Salva</button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.modal-box {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: 0 8px 40px rgba(0,0,0,.25);
  padding: 28px;
  width: 480px;
  max-width: 100%;
}
.modal-title {
  font-size: 17px;
  font-weight: 700;
  margin-bottom: 20px;
}
.modal-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}
.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
@media (max-width: 480px) {
  .modal-fields { grid-template-columns: 1fr; }
}
</style>
