<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ExceptionItem } from '@/composables/useDashboardData'
import type { Severity } from '@/types/metrics'

const props = defineProps<{
  exceptions: ExceptionItem[]
  regionName: string
}>()

const VISIBLE = 8
const SEVERITY_COLOR: Record<Severity, string> = { high: 'error', medium: 'warning', low: 'info' }

const expanded = ref(false)
watch(() => props.regionName, () => (expanded.value = false))

const visible = computed(() => (expanded.value ? props.exceptions : props.exceptions.slice(0, VISIBLE)))

const opened = (days: number) =>
  days === 0 ? 'Opened today' : `Opened ${days} day${days === 1 ? '' : 's'} ago`
</script>

<template>
  <div class="ff-card detail-card d-flex flex-column">
    <div class="d-flex align-center ga-2 mb-4">
      <span class="ff-section-title">Open exceptions</span>
      <span class="count-badge ff-caption">{{ exceptions.length }}</span>
    </div>

    <div v-if="exceptions.length === 0" class="empty d-flex flex-column align-center justify-center ga-2 text-center">
      <v-icon icon="mdi-check-circle-outline" color="success" size="32" />
      <span class="ff-body">No open exceptions in {{ regionName }}.</span>
    </div>

    <template v-else>
      <ul :class="['exception-list', { 'exception-list--expanded': expanded }]">
        <li v-for="e in visible" :key="e.id" class="exception">
          <v-chip
            :color="SEVERITY_COLOR[e.severity]"
            variant="tonal"
            size="x-small"
            rounded="pill"
            class="severity-chip"
          >
            {{ e.severity }}
          </v-chip>
          <div class="exception__text">
            <div class="ff-label">{{ e.type }}</div>
            <div class="ff-body text-muted text-truncate">{{ e.regionName }} · {{ e.customer }}</div>
          </div>
          <span class="ff-caption text-muted text-no-wrap">{{ opened(e.daysOpen) }}</span>
        </li>
      </ul>

      <v-btn
        v-if="!expanded && exceptions.length > VISIBLE"
        variant="text"
        color="primary"
        rounded="lg"
        class="text-none ff-label align-self-start mt-2"
        @click="expanded = true"
      >
        Show all ({{ exceptions.length }})
      </v-btn>
    </template>
  </div>
</template>

<style scoped>
.detail-card {
  height: 100%;
  padding: 24px;
}

.count-badge {
  min-width: 24px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgb(var(--v-theme-surface-variant));
  text-align: center;
  font-weight: 500;
}

.exception-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.exception-list--expanded {
  max-height: 504px;
  overflow-y: auto;
}

.exception {
  display: grid;
  grid-template-columns: 72px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.exception:last-child {
  border-bottom: none;
}

.exception__text {
  min-width: 0;
}

.severity-chip {
  justify-self: start;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.empty {
  flex: 1;
  min-height: 200px;
}
</style>
