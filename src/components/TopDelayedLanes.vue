<script setup lang="ts">
import type { LaneRow, RegionStatus } from '@/composables/useDashboardData'
import { formatNumber } from '@/utils/format'

defineProps<{
  lanes: LaneRow[]
  regionName: string
}>()

// Bars span 80–100% so small on-time differences between lanes are visible.
const BAR_MIN = 80
const barWidth = (rate: number) => `${Math.min(100, Math.max(0, ((rate - BAR_MIN) / (100 - BAR_MIN)) * 100))}%`

const STATUS: Record<RegionStatus, { label: string; color: string }> = {
  'on-track': { label: 'On track', color: 'success' },
  watch: { label: 'Watch', color: 'warning' },
  'at-risk': { label: 'At risk', color: 'error' },
}
</script>

<template>
  <div class="ff-card lanes-card">
    <div class="d-flex align-center justify-space-between mb-4">
      <div class="ff-section-header">
        <v-icon icon="mdi-map-marker-path" size="20" />
        <span class="ff-section-title">Top delayed lanes</span>
      </div>
      <span class="ff-caption text-muted">Last 30 days · lowest on-time</span>
    </div>

    <p v-if="lanes.length === 0" class="ff-body text-muted">No lanes in {{ regionName }}.</p>

    <ol v-else class="lane-list">
      <li v-for="lane in lanes" :key="lane.id" class="lane">
        <div class="lane__text">
          <div class="ff-label text-truncate">{{ lane.name }}</div>
          <div class="ff-caption text-muted text-truncate">
            {{ lane.regionName }} · {{ lane.carrier }} · {{ formatNumber(lane.loads) }} loads
          </div>
        </div>
        <div class="lane__rate">
          <div class="ff-label text-right">{{ lane.onTimeRate.toFixed(1) }}%</div>
          <div class="lane__bar" aria-hidden="true">
            <span
              :class="`bg-${STATUS[lane.status].color}`"
              :style="{ width: barWidth(lane.onTimeRate) }"
            />
          </div>
        </div>
        <span class="lane__status ff-caption">
          <span :class="`lane__dot bg-${STATUS[lane.status].color}`" aria-hidden="true" />
          {{ STATUS[lane.status].label }}
        </span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.lanes-card {
  padding: 24px;
}

.lane-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.lane {
  display: grid;
  grid-template-columns: 1fr 120px 72px;
  align-items: center;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.lane:last-child {
  border-bottom: none;
}

.lane__text {
  min-width: 0;
}

.lane__bar {
  height: 4px;
  margin-top: 6px;
  border-radius: 2px;
  background: rgb(var(--v-theme-surface-variant));
  overflow: hidden;
}

.lane__bar span {
  display: block;
  height: 100%;
  border-radius: 2px;
}

.lane__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.lane__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
