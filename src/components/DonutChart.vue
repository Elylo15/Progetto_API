<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { Chart, DoughnutController, ArcElement, Tooltip, Legend } from 'chart.js'
import { useFinancesStore, CATEGORIES, CATEGORY_COLORS } from '@/stores/finances'
import { fmt } from '@/utils/formatters'

Chart.register(DoughnutController, ArcElement, Tooltip, Legend)

const store = useFinancesStore()
const canvas = ref(null)
let chart = null

const hasData = computed(() => Object.values(store.totalByCategory).some(v => v > 0))

const activeCats   = computed(() => CATEGORIES.filter(c => store.totalByCategory[c] > 0))
const chartData    = computed(() => activeCats.value.map(c => store.totalByCategory[c]))
const chartColors  = computed(() => activeCats.value.map(c => CATEGORY_COLORS[c]))
const total        = computed(() => chartData.value.reduce((a, b) => a + b, 0))

const centerTextPlugin = {
  id: 'centerText',
  beforeDraw(ch) {
    const { width, height, ctx: c } = ch
    c.save()
    c.font = 'bold 15px system-ui'
    c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#111827'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(fmt(total.value), width / 2, height / 2 - 8)
    c.font = '11px system-ui'
    c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#6B7280'
    c.fillText('totale', width / 2, height / 2 + 10)
    c.restore()
  }
}

function buildChart() {
  if (!canvas.value) return
  if (chart) { chart.destroy(); chart = null }

  chart = new Chart(canvas.value, {
    type: 'doughnut',
    data: {
      labels: activeCats.value,
      datasets: [{
        data: chartData.value,
        backgroundColor: chartColors.value,
        borderWidth: 2,
        borderColor: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#fff',
        hoverOffset: 6,
      }]
    },
    options: {
      cutout: '68%',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${fmt(ctx.raw)}  (${total.value > 0 ? Math.round(ctx.raw / total.value * 100) : 0}%)`
          }
        }
      }
    },
    plugins: [centerTextPlugin]
  })
}

function updateChart() {
  if (!chart) { buildChart(); return }
  chart.data.labels = activeCats.value
  chart.data.datasets[0].data = chartData.value
  chart.data.datasets[0].backgroundColor = chartColors.value
  chart.update()
}

watch(() => store.currentMonth, updateChart)
watch(() => store.variableExpenses, updateChart, { deep: true })

onMounted(buildChart)
onUnmounted(() => { if (chart) chart.destroy() })
</script>

<template>
  <div>
    <div style="position: relative; height: 210px;">
      <canvas v-show="hasData" ref="canvas"></canvas>
      <div v-if="!hasData" class="empty-state" style="height: 210px; display: flex; align-items: center; justify-content: center;">
        <p>Nessuna spesa questo mese</p>
      </div>
    </div>
    <!-- Legend -->
    <div class="legend" v-if="hasData">
      <div v-for="(cat, i) in activeCats" :key="cat" class="legend-item">
        <span class="legend-dot" :style="{ background: CATEGORY_COLORS[cat] }"></span>
        <span>{{ cat }}</span>
        <span class="legend-pct">{{ total > 0 ? Math.round(chartData[i] / total * 100) : 0 }}%</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 14px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
}
.legend-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.legend-pct { color: var(--muted); }
</style>
