<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import { useTheme } from 'vuetify'
import type { ChartData, ChartOptions, Plugin } from 'chart.js'
import { withAlpha } from '@/utils/format'

const props = defineProps<{
  labels: string[]
  values: number[]
  target: number
  activeStart: number
  activeEnd: number
  year: string
}>()

const theme = useTheme()
const colors = computed(() => theme.current.value.colors)
const inRange = (i: number) => i >= props.activeStart && i <= props.activeEnd

const pointColors = computed(() =>
  props.values.map((v, i) => {
    const color = v < props.target ? colors.value.error! : colors.value.primary!
    return inRange(i) ? color : withAlpha(color, 0.3)
  }),
)

const chartData = computed<ChartData<'line'>>(() => ({
  labels: props.labels,
  datasets: [
    {
      label: 'On-time rate',
      data: props.values,
      borderColor: colors.value.primary,
      borderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 5,
      pointBackgroundColor: pointColors.value,
      pointBorderColor: pointColors.value,
      segment: {
        borderColor: (ctx) =>
          inRange(ctx.p0DataIndex) && inRange(ctx.p1DataIndex)
            ? colors.value.primary
            : withAlpha(colors.value.primary!, 0.3),
      },
      tension: 0.3,
    },
    {
      label: `Target ${props.target}%`,
      data: props.labels.map(() => props.target),
      borderColor: colors.value.accent,
      borderWidth: 1.5,
      borderDash: [6, 4],
      pointRadius: 0,
      pointHoverRadius: 0,
    },
  ],
}))

const targetLabel: Plugin<'line'> = {
  id: 'targetLabel',
  afterDatasetsDraw(chart) {
    const y = chart.scales.y?.getPixelForValue(props.target)
    if (y === undefined) return
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.fillStyle = colors.value['accent-text']!
    ctx.font = "500 12px 'Inter', system-ui, sans-serif"
    ctx.textAlign = 'right'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`Target ${props.target}%`, chartArea.right, y - 4)
    ctx.restore()
  },
}

const options = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  scales: {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: { color: colors.value.muted },
    },
    y: {
      min: 85,
      max: 100,
      grid: { color: withAlpha(colors.value.border!, 0.5) },
      border: { display: false },
      ticks: { color: colors.value.muted, stepSize: 5, callback: (v) => `${v}%` },
    },
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      filter: (item) => item.datasetIndex === 0,
      callbacks: {
        title: (items) => `${items[0]?.label ?? ''} ${props.year}`,
        label: (item) => `On-time: ${Number(item.raw).toFixed(1)}%`,
      },
    },
  },
}))
</script>

<template>
  <div class="ff-card chart-card">
    <div class="ff-section-header mb-4">
      <v-icon icon="mdi-truck-fast" size="20" />
      <span class="ff-section-title">On-time delivery rate</span>
    </div>
    <div class="chart-card__canvas">
      <Line
        :data="chartData"
        :options="options"
        :plugins="[targetLabel]"
        update-mode="none"
        aria-label="On-time delivery rate by month, with 95% target line"
      />
    </div>
  </div>
</template>

<style scoped>
.chart-card {
  display: flex;
  flex-direction: column;
  height: 360px;
  padding: 24px;
}

.chart-card__canvas {
  position: relative;
  flex: 1;
  min-height: 0;
}
</style>
