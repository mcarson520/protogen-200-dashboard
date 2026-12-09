<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import FilterBar from '@/components/FilterBar.vue'
import MetricCard from '@/components/MetricCard.vue'
import ShipmentVolumeChart from '@/components/ShipmentVolumeChart.vue'
import OnTimeRateChart from '@/components/OnTimeRateChart.vue'
import RegionalPerformanceTable from '@/components/RegionalPerformanceTable.vue'
import ExceptionsPanel from '@/components/ExceptionsPanel.vue'
import TopDelayedLanes from '@/components/TopDelayedLanes.vue'
import RegionMap from '@/components/RegionMap.vue'
import ChatPanel from '@/components/ChatPanel.vue'
import { useDashboardData } from '@/composables/useDashboardData'
import { useChatAnswers } from '@/composables/useChatAnswers'
import { HUBS, HUB_LANES } from '@/data/regions'

const dashboard = useDashboardData()
const {
  meta,
  dataAsOfLabel,
  regions,
  periodOptions,
  monthLabels,
  onTimeTarget,
  period,
  region,
  isDefault,
  reset,
  activeRange,
  selectedRegionName,
  kpis,
  volumeSeries,
  onTimeByMonth,
  regionalRows,
  exceptions,
  highSeverityCount,
  delayedLanes,
  lastUpdatedLabel,
} = dashboard

const chat = useChatAnswers(dashboard)

const year = meta.dataAsOf.slice(0, 4)
</script>

<template>
  <AppHeader :company="meta.company" :data-as-of="dataAsOfLabel" />

  <v-main>
    <v-container fluid class="ff-container">
      <FilterBar
        v-model:period="period"
        v-model:region="region"
        :period-options="periodOptions"
        :regions="regions"
        :show-reset="!isDefault"
        :live-label="lastUpdatedLabel"
        class="mb-6"
        @reset="reset"
      />

      <v-row>
        <v-col v-for="kpi in kpis" :key="kpi.key" cols="12" sm="6" lg="3">
          <MetricCard
            :label="kpi.label"
            :value="kpi.value"
            :format="kpi.format"
            :icon="kpi.icon"
            :caption="kpi.caption"
            :trend-direction="kpi.trendDirection"
            :trend-value="kpi.trendValue"
            :trend-label="kpi.trendLabel"
            :higher-is-better="kpi.higherIsBetter"
            :status="kpi.status"
            :status-label="kpi.statusLabel"
          >
            <template v-if="kpi.key === 'exceptions'" #caption>
              <span v-if="highSeverityCount > 0" class="high-severity-badge">
                <v-icon icon="mdi-alert" size="14" />
                {{ highSeverityCount }} high severity
              </span>
              <span v-else>No high severity</span>
            </template>
          </MetricCard>
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" lg="7">
          <ShipmentVolumeChart
            :labels="monthLabels"
            :series="volumeSeries"
            :active-start="activeRange.start"
            :active-end="activeRange.end"
            :year="year"
          />
        </v-col>
        <v-col cols="12" lg="5">
          <OnTimeRateChart
            :labels="monthLabels"
            :values="onTimeByMonth"
            :target="onTimeTarget"
            :active-start="activeRange.start"
            :active-end="activeRange.end"
            :year="year"
          />
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" lg="7">
          <RegionalPerformanceTable
            :rows="regionalRows"
            :selected-region="region"
            class="h-100"
            @select="region = $event"
          />
        </v-col>
        <v-col cols="12" lg="5">
          <div class="ff-card map-card h-100">
            <div class="d-flex align-center justify-space-between mb-4">
              <div class="ff-section-header">
                <v-icon icon="mdi-map-marker-radius-outline" size="20" />
                <span class="ff-section-title">Regional on-time performance</span>
              </div>
              <span class="ff-caption text-muted">Click a region to filter</span>
            </div>
            <RegionMap
              :regions="regionalRows"
              :selected-region="region"
              :hubs="HUBS"
              :hub-lanes="HUB_LANES"
              @select="region = $event"
            />
          </div>
        </v-col>
      </v-row>

      <v-row>
        <v-col cols="12" lg="7">
          <TopDelayedLanes :lanes="delayedLanes" :region-name="selectedRegionName" />
        </v-col>
        <v-col cols="12" lg="5">
          <ExceptionsPanel :exceptions="exceptions" :region-name="selectedRegionName" />
        </v-col>
      </v-row>
    </v-container>
  </v-main>

  <ChatPanel
    title="Ask FastForward"
    subtitle="AI assistant"
    :context="chat.contextLabel.value"
    :welcome="chat.welcome"
    :suggestions="chat.suggestions"
    :answer="chat.answer"
  />
</template>

<style scoped>
.map-card {
  padding: 24px;
}

.high-severity-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px 2px 6px;
  border-radius: 999px;
  background: rgba(var(--v-theme-error), 0.12);
  color: rgb(var(--v-theme-error-text));
  font-weight: 600;
}
</style>
