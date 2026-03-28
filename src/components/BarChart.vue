<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const store = useFinancesStore()
const canvas = ref(null)
let chart = null

const labels  = computed(() => CATEGORIES.filter(c =>
  (store.categoryBudgets[c] || 0) > 0 || (store.totalByCategory[c] || 0) > 0
))

const budgetVals = computed(() => labels.value.map(c => store.categoryBudgets[c] || 0))
const actualVals = computed(() => labels.value.map(c => store.totalByCategory[c] || 0))
const actualColors = computed(() =>
  labels.value.map(c => {
    const b = store.categoryBudgets[c] || 0
    if (b > 0 && store.totalByCategory[c] > b) return '#E02424'
    if (b > 0 && store.totalByCategory[c] / b > 0.85) return '#C27803'
    return CATEGORY_COLORS[c]
  })
)

function buildChart() {
  if (!canvas.value) return
  if (chart) { chart.destroy(); chart = null }

  chart = new Chart(canvas.value, {
    type: 'bar',
    data: {
      labels: labels.value,
      datasets: [
        {
          label: 'Budget',
          data: budgetVals.value,
          backgroundColor: 'transparent',
          borderColor: '#CBD5E1',
          borderWidth: 2,
          borderRadius: 4,
          borderSkipped: false,
        },
        {
          label: 'Effettivo',
          data: actualVals.value,
          backgroundColor: actualColors.value,
          borderRadius: 4,
          borderSkipped: false,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: 10 },
            color: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(),
            maxRotation: 35,
          }
        },
        y: {
          grid: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--border').trim(),
          },
          ticks: {
            font: { size: 11 },
            color: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(),
            callback: v => `€${v}`
          }
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 12, font: { size: 12 } }
        },
        tooltip: { callbacks: { label: ctx => ` ${fmt(ctx.raw)}` } }
      }
    }
  })
}

function updateChart() {
  if (!chart) { buildChart(); return }
  chart.data.labels = labels.value
  chart.data.datasets[0].data = budgetVals.value
  chart.data.datasets[1].data = actualVals.value
  chart.data.datasets[1].backgroundColor = actualColors.value
  chart.update()
}

watch(() => store.currentMonth, updateChart)
watch(() => store.variableExpenses, updateChart, { deep: true })
watch(() => store.categoryBudgets, updateChart, { deep: true })

onMounted(buildChart)
onUnmounted(() => { if (chart) chart.destroy() })
</script>

<template>
  <div style="position: relative; height: 240px;">
    <canvas ref="canvas"></canvas>
    <div v-if="!labels.length" class="empty-state" style="height: 240px; display: flex; align-items: center; justify-content: center;">
      <p>Configura i budget nelle <RouterLink to="/impostazioni">impostazioni</RouterLink></p>
    </div>
  </div>
</template>
