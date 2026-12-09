<script setup lang="ts">
import type { RegionalRow, RegionFilter, RegionStatus } from '@/composables/useDashboardData'
import type { RegionId } from '@/types/metrics'
import { formatNumber } from '@/utils/format'

defineProps<{
  rows: RegionalRow[]
  selectedRegion: RegionFilter
}>()

const emit = defineEmits<{ select: [region: RegionId] }>()

const STATUS: Record<RegionStatus, { label: string; color: string }> = {
  'on-track': { label: 'On track', color: 'success' },
  watch: { label: 'Watch', color: 'warning' },
  'at-risk': { label: 'At risk', color: 'error' },
}
</script>

<template>
  <div class="ff-card detail-card">
    <div class="ff-section-header mb-4">
      <v-icon icon="mdi-warehouse" size="20" />
      <span class="ff-section-title">Regional performance</span>
    </div>
    <v-table density="comfortable" class="regional-table">
      <thead>
        <tr>
          <th class="text-left">Region</th>
          <th class="text-right">Loads</th>
          <th class="text-right">On-time %</th>
          <th class="text-right">Avg. transit</th>
          <th class="text-right">Open exceptions</th>
          <th class="text-left">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in rows"
          :key="row.id"
          :class="['regional-table__row', { 'regional-table__row--selected': row.id === selectedRegion }]"
          tabindex="0"
          role="button"
          :aria-pressed="row.id === selectedRegion"
          :aria-label="`Filter to ${row.name}`"
          @click="emit('select', row.id)"
          @keydown.enter.prevent="emit('select', row.id)"
          @keydown.space.prevent="emit('select', row.id)"
        >
          <td class="text-left ff-label">{{ row.name }}</td>
          <td class="text-right">{{ formatNumber(row.shipments) }}</td>
          <td class="text-right">{{ row.onTimeRate.toFixed(1) }}%</td>
          <td class="text-right">{{ row.avgTransitDays.toFixed(1) }} days</td>
          <td class="text-right">{{ row.openExceptions }}</td>
          <td class="text-left">
            <span class="d-inline-flex align-center ga-2">
              <span :class="`regional-table__dot bg-${STATUS[row.status].color}`" aria-hidden="true" />
              {{ STATUS[row.status].label }}
            </span>
          </td>
        </tr>
      </tbody>
    </v-table>
  </div>
</template>

<style scoped>
.detail-card {
  padding: 24px;
}

.regional-table {
  background: transparent;
  font-size: 14px;
  line-height: 20px;
}

.regional-table :deep(th) {
  background: rgb(var(--v-theme-surface-variant)) !important;
  color: rgb(var(--v-theme-muted)) !important;
  font-size: 12px;
  font-weight: 500 !important;
}

.regional-table :deep(th:first-child) {
  border-top-left-radius: 6px;
}

.regional-table :deep(th:last-child) {
  border-top-right-radius: 6px;
}

.regional-table__row {
  cursor: pointer;
}

.regional-table__row:hover {
  background: rgba(var(--v-theme-primary), 0.04);
}

.regional-table__row--selected,
.regional-table__row--selected:hover {
  background: rgba(var(--v-theme-primary), 0.08);
}

.regional-table__row--selected td:first-child {
  box-shadow: inset 3px 0 0 rgb(var(--v-theme-primary));
  font-weight: 600;
}

.regional-table__row:focus-visible {
  outline-offset: -2px;
}

.regional-table__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
