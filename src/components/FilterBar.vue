<script setup lang="ts">
import { computed } from 'vue'
import type { PeriodOption, RegionFilter } from '@/composables/useDashboardData'
import type { Region } from '@/types/metrics'

const props = defineProps<{
  periodOptions: PeriodOption[]
  period: string
  regions: Region[]
  region: RegionFilter
  showReset: boolean
  liveLabel?: string
}>()

const emit = defineEmits<{
  'update:period': [value: string]
  'update:region': [value: RegionFilter]
  reset: []
}>()

const MONTHS_HEADER = '__months'

const periodItems = computed(() => {
  const summary = props.periodOptions.filter((p) => p.kind !== 'month')
  const months = props.periodOptions.filter((p) => p.kind === 'month')
  return [
    ...summary.map((p) => ({ title: p.title, value: p.value, header: false })),
    { title: 'Months', value: MONTHS_HEADER, header: true },
    ...months.map((p) => ({ title: p.title, value: p.value, header: false })),
  ]
})

const regionOptions = computed(() => [
  { value: 'all' as RegionFilter, title: 'All regions' },
  ...props.regions.map((r) => ({ value: r.id as RegionFilter, title: r.name })),
])

function onPeriod(value: string | null) {
  if (value && value !== MONTHS_HEADER) emit('update:period', value)
}

function onRegion(value: unknown) {
  if (typeof value === 'string' && value !== props.region) emit('update:region', value as RegionFilter)
}
</script>

<template>
  <div class="filter-bar d-flex align-center flex-wrap">
    <div class="d-flex align-center ga-3">
      <span class="ff-label text-muted">Period</span>
      <v-select
        :model-value="period"
        :items="periodItems"
        item-title="title"
        item-value="value"
        variant="outlined"
        density="comfortable"
        prepend-inner-icon="mdi-calendar-blank-outline"
        hide-details
        aria-label="Period"
        class="filter-bar__period"
        @update:model-value="onPeriod"
      >
        <template #item="{ item, props: itemProps }">
          <v-list-subheader v-if="item.raw.header">{{ item.raw.title }}</v-list-subheader>
          <v-list-item v-else v-bind="itemProps" />
        </template>
      </v-select>
    </div>

    <div class="d-flex align-center ga-3">
      <span class="ff-label text-muted">Region</span>
      <v-chip-group :model-value="region" mandatory selected-class="" @update:model-value="onRegion">
        <v-chip
          v-for="opt in regionOptions"
          :key="opt.value"
          :value="opt.value"
          :variant="region === opt.value ? 'flat' : 'outlined'"
          :color="region === opt.value ? 'accent' : undefined"
          :class="['ff-label', { 'filter-bar__chip--idle': region !== opt.value }]"
          rounded="lg"
        >
          {{ opt.title }}
        </v-chip>
      </v-chip-group>
    </div>

    <div class="d-flex align-center ga-4 ms-auto">
      <v-btn
        v-if="showReset"
        variant="text"
        prepend-icon="mdi-restore"
        rounded="lg"
        class="text-none ff-label"
        @click="emit('reset')"
      >
        Reset filters
      </v-btn>
      <span v-if="liveLabel" class="filter-bar__live ff-caption text-muted">
        <span class="filter-bar__live-dot" aria-hidden="true" />
        {{ liveLabel }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.filter-bar {
  gap: 16px 32px;
  min-height: 56px;
}

.filter-bar__period {
  width: 220px;
  flex: none;
}

.filter-bar__live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.filter-bar__live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
  box-shadow: 0 0 0 3px rgba(var(--v-theme-success), 0.18);
}

.filter-bar__chip--idle {
  color: rgb(var(--v-theme-muted));
  border-color: rgb(var(--v-theme-border));
}
</style>
