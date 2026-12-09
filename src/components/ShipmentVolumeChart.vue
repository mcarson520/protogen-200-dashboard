<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { useTheme } from 'vuetify'
import type { ChartData, ChartOptions } from 'chart.js'
import type { VolumeSeries } from '@/composables/useDashboardData'
import { formatNumber, formatThousands, withAlpha } from '@/utils/format'

const props = defineProps<{
  labels: string[]
  series: VolumeSeries[]
  activeStart: number
  activeEnd: number
  year: string
}>()

const theme = useTheme()
const colors = computed(() => theme.current.value.colors)
const regionColor = (id: string) => colors.value[`region-${id}`] ?? colors.value.primary!
const inRange = (i: number) => i >= props.activeStart && i <= props.activeEnd

const chartData = computed<ChartData<'bar'>>(() => ({
  labels: props.labels,
  datasets: props.series.map((s, idx) => {
    const color = regionColor(s.id)
    const isTop = idx === props.series.length - 1
    return {
      label: s.name,
      data: s.values,
      backgroundColor: s.values.map((_, i) => (inRange(i) ? color : withAlpha(color, 0.3))),
      hoverBackgroundColor: color,
      // Thin white line between stacked segments keeps similar blues/grays apart.
      borderColor: colors.value.surface,
      borderWidth: idx === 0 ? 0 : { top: 0, right: 0, bottom: 1, left: 0 },
      borderRadius: isTop ? { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 } : 0,
      borderSkipped: false,
      maxBarThickness: 32,
    }
  }),
}))

const options = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'nearest', intersect: true },
  scales: {
    x: {
      stacked: true,
      grid: { display: false },
      border: { display: false },
      ticks: { color: colors.value.muted },
    },
    y: {
      stacked: true,
      grid: { color: withAlpha(colors.value.border!, 0.5) },
      border: { display: false },
      ticks: { color: colors.value.muted, callback: (v) => formatThousands(Number(v)) },
    },
  },
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: colors.value.muted,
        usePointStyle: true,
        pointStyle: 'circle',
        boxWidth: 8,
        boxHeight: 8,
        padding: 16,
        // Use the full region color, not the first bar's (which may be dimmed).
        generateLabels: (chart) =>
          chart.data.datasets.map((ds, i) => ({
            text: ds.label ?? '',
            fillStyle: regionColor(props.series[i]?.id ?? ''),
            strokeStyle: regionColor(props.series[i]?.id ?? ''),
            fontColor: colors.value.muted,
            lineWidth: 0,
            pointStyle: 'circle',
            hidden: !chart.isDatasetVisible(i),
            datasetIndex: i,
          })),
      },
    },
    tooltip: {
      callbacks: {
        title: (items) => `${items[0]?.label ?? ''} ${props.year}`,
        label: (item) => `${item.dataset.label}: ${formatNumber(Number(item.raw))} loads`,
      },
    },
  },
}))
</script>

<template>
  <div class="ff-card chart-card">
    <div class="ff-section-header mb-4">
      <v-icon icon="mdi-package-variant" size="20" />
      <span class="ff-section-title">Load volume by month</span>
    </div>
    <div class="chart-card__canvas">
      <Bar :data="chartData" :options="options" update-mode="none" aria-label="Load volume by month, stacked by region" />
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
