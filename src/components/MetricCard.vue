<script setup lang="ts">
import { computed } from 'vue'
import { formatValue, type MetricFormat } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    label: string
    value: number
    format: MetricFormat
    icon?: string
    caption?: string
    trendDirection?: 'up' | 'down' | 'flat'
    trendValue?: string
    trendLabel?: string
    higherIsBetter?: boolean
    status?: 'default' | 'warning' | 'critical'
    statusLabel?: string
    loading?: boolean
  }>(),
  { higherIsBetter: true, status: 'default', loading: false },
)

const formatted = computed(() => formatValue(props.value, props.format))

const trendIcon = computed(
  () => ({ up: 'mdi-arrow-up', down: 'mdi-arrow-down', flat: 'mdi-minus' })[props.trendDirection ?? 'flat'],
)

const statusColor = computed(() => (props.status === 'critical' ? 'error' : 'warning'))

const trendColor = computed(() => {
  if (props.trendDirection === 'flat') return 'muted'
  const good = (props.trendDirection === 'up') === props.higherIsBetter
  return good ? 'success' : 'error'
})

// Text uses the darker "-text" shade so small type meets WCAG AA on white.
const trendTextClass = computed(() =>
  trendColor.value === 'muted' ? 'text-muted' : `text-${trendColor.value}-text`,
)
</script>

<template>
  <div class="ff-card metric-card">
    <div class="d-flex align-center ga-2">
      <span class="ff-label text-muted">{{ label }}</span>
      <v-spacer />
      <span
        v-if="status !== 'default' && statusLabel"
        :class="`metric-card__badge bg-${statusColor}`"
      >
        {{ statusLabel }}
      </span>
      <v-icon v-if="icon" :icon="icon" size="20" color="muted" />
    </div>

    <v-skeleton-loader v-if="loading" type="heading" class="metric-card__skeleton mt-3" />
    <div v-else class="ff-display mt-3">{{ formatted }}</div>

    <div v-if="caption || $slots.caption" class="ff-caption text-muted mt-1 d-flex align-center">
      <slot name="caption">{{ caption }}</slot>
    </div>

    <div v-if="trendDirection && trendValue" class="d-flex align-center ga-1 mt-3 ff-caption">
      <v-icon :icon="trendIcon" size="16" :color="trendColor" />
      <span :class="[trendTextClass, 'font-weight-medium']">{{ trendValue }}</span>
      <span v-if="trendLabel" class="text-muted">{{ trendLabel }}</span>
    </div>
  </div>
</template>

<style scoped>
.metric-card {
  position: relative;
  overflow: hidden;
  height: 100%;
  min-height: 152px;
  padding: 20px;
}

.metric-card__badge {
  flex: none;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  white-space: nowrap;
}

.metric-card__skeleton {
  background: transparent;
}
</style>
