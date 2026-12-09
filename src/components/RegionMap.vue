<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTheme } from 'vuetify'
import { geoAlbersUsa, geoPath } from 'd3-geo'
import { feature, merge, mesh } from 'topojson-client'
import type { GeometryCollection, GeometryObject, MultiPolygon, Polygon, Topology } from 'topojson-specification'
import type { FeatureCollection, Geometry } from 'geojson'
import statesTopology from 'us-atlas/states-10m.json'
import type { RegionId } from '@/types/metrics'
import type { RegionFilter, RegionStatus } from '@/composables/useDashboardData'
import { LABEL_EXCLUDED_STATES, LABEL_OFFSETS, REGION_BY_FIPS, STATE_FIPS, type Hub } from '@/data/regions'
import { formatNumber } from '@/utils/format'

export interface MapRegion {
  id: RegionId
  name: string
  onTimeRate: number
  status: RegionStatus
  shipments: number
  openExceptions: number
}

const props = withDefaults(
  defineProps<{
    regions: MapRegion[]
    selectedRegion: RegionFilter
    hubs?: Hub[]
    hubLanes?: [string, string][]
  }>(),
  { hubs: () => [], hubLanes: () => [] },
)

const emit = defineEmits<{ select: [region: RegionId] }>()

// ---- Static geography (computed once per module) -------------------------------------------
type StatesTopology = Topology<{ states: GeometryCollection<{ name: string }> }>
const topology = statesTopology as unknown as StatesTopology
const regionOf = (g: GeometryObject) => REGION_BY_FIPS[String(g.id)]
const geometries = topology.objects.states.geometries.filter((g) => regionOf(g))
const statesCollection = feature(topology, { type: 'GeometryCollection', geometries }) as FeatureCollection<
  Geometry,
  { name: string }
>
const stateBorders = mesh(topology, topology.objects.states, (a, b) => a !== b)
const regionBorders = mesh(
  topology,
  topology.objects.states,
  (a, b) => a !== b && regionOf(a) !== undefined && regionOf(a) !== regionOf(b),
)
const excludedFips = new Set(LABEL_EXCLUDED_STATES.map((s) => STATE_FIPS[s]))
const regionIds = [...new Set(geometries.map((g) => regionOf(g)!))]
// Every state in us-atlas is a Polygon or MultiPolygon, which is what merge() expects.
const polygons = geometries as (Polygon | MultiPolygon)[]
const regionShapes = regionIds.map((id) => ({
  id,
  shape: merge(topology, polygons.filter((g) => regionOf(g) === id)),
  labelShape: merge(
    topology,
    polygons.filter((g) => regionOf(g) === id && !excludedFips.has(String(g.id))),
  ),
}))

// ---- Responsive sizing -------------------------------------------------------------------
const ASPECT = 0.62
const PAD = 8
const container = ref<HTMLElement | null>(null)
const width = ref(0)
const height = computed(() => Math.round(width.value * ASPECT))
let observer: ResizeObserver | undefined

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = Math.floor(entry.contentRect.width)
  })
  if (container.value) observer.observe(container.value)
})
onBeforeUnmount(() => observer?.disconnect())

const projection = computed(() =>
  geoAlbersUsa().fitExtent(
    [
      [PAD, PAD],
      [Math.max(PAD + 1, width.value - PAD), Math.max(PAD + 1, height.value - PAD)],
    ],
    statesCollection,
  ),
)
const path = computed(() => geoPath(projection.value))

// ---- Theme + data lookups ----------------------------------------------------------------
const theme = useTheme()
const colors = computed(() => theme.current.value.colors)
const STATUS_COLOR: Record<RegionStatus, 'success' | 'warning' | 'error'> = {
  'on-track': 'success',
  watch: 'warning',
  'at-risk': 'error',
}
const LEGEND: { status: RegionStatus; label: string }[] = [
  { status: 'on-track', label: 'On track ≥95%' },
  { status: 'watch', label: 'Watch 92–94.9%' },
  { status: 'at-risk', label: 'At risk <92%' },
]
const byId = computed(() => new Map(props.regions.map((r) => [r.id, r])))
const fillFor = (id: RegionId) => {
  const r = byId.value.get(id)
  return r ? colors.value[STATUS_COLOR[r.status]] : colors.value.border
}
const isDimmed = (id: RegionId) => props.selectedRegion !== 'all' && props.selectedRegion !== id

// ---- Drawn layers --------------------------------------------------------------------------
const statePaths = computed(() =>
  statesCollection.features.map((f) => ({
    key: String(f.id),
    region: REGION_BY_FIPS[String(f.id)]!,
    d: path.value(f) ?? '',
  })),
)

const regionPaths = computed(() =>
  regionShapes.map((r) => {
    const [x, y] = path.value.centroid(r.labelShape)
    const [ox, oy] = LABEL_OFFSETS[r.id] ?? [0, 0]
    return { id: r.id, d: path.value(r.shape) ?? '', labelX: x + ox * width.value, labelY: y + oy * height.value }
  }),
)

const stateBorderPath = computed(() => path.value(stateBorders) ?? '')
const regionBorderPath = computed(() => path.value(regionBorders) ?? '')

const hubPoints = computed(() =>
  props.hubs
    .map((h) => {
      const p = projection.value(h.coordinates)
      return p ? { ...h, x: p[0], y: p[1] } : null
    })
    .filter((h): h is Hub & { x: number; y: number } => h !== null),
)

const lanePaths = computed(() => {
  const hubs = new Map(hubPoints.value.map((h) => [h.id, h]))
  return props.hubLanes.flatMap(([from, to]) => {
    const a = hubs.get(from)
    const b = hubs.get(to)
    if (!a || !b) return []
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    // Bend each lane sideways by 18% of its length, always arching upward.
    let nx = -dy / len
    let ny = dx / len
    if (ny > 0) {
      nx = -nx
      ny = -ny
    }
    const bend = len * 0.18
    const cx = (a.x + b.x) / 2 + nx * bend
    const cy = (a.y + b.y) / 2 + ny * bend
    return [{ key: `${from}-${to}`, d: `M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}` }]
  })
})

// ---- Tooltip ---------------------------------------------------------------------------------
const hovered = ref<RegionId | null>(null)
const tip = ref({ x: 0, y: 0 })
const hoveredRegion = computed(() => (hovered.value ? byId.value.get(hovered.value) : undefined))

function onMove(id: RegionId, event: MouseEvent) {
  const box = container.value?.getBoundingClientRect()
  if (!box) return
  hovered.value = id
  tip.value = { x: event.clientX - box.left, y: event.clientY - box.top }
}

function onFocus(id: RegionId) {
  const r = regionPaths.value.find((p) => p.id === id)
  hovered.value = id
  if (r) tip.value = { x: r.labelX, y: r.labelY - 12 }
}

const tipStyle = computed(() => {
  const x = Math.min(Math.max(tip.value.x, 90), Math.max(90, width.value - 90))
  return { left: `${x}px`, top: `${tip.value.y}px` }
})

const label = (id: RegionId) => {
  const r = byId.value.get(id)
  return r ? `${r.name}: ${r.onTimeRate.toFixed(1)}% on time. Filter to ${r.name}.` : id
}
</script>

<template>
  <div ref="container" class="region-map">
    <svg v-if="width > 0" :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" role="group" aria-label="US map of regional on-time performance">
      <g class="region-map__states" aria-hidden="true">
        <path
          v-for="s in statePaths"
          :key="s.key"
          :d="s.d"
          :fill="fillFor(s.region)"
          :fill-opacity="isDimmed(s.region) ? 0.55 : 0.85"
        />
      </g>
      <path class="region-map__state-borders" :d="stateBorderPath" aria-hidden="true" />
      <path class="region-map__region-borders" :d="regionBorderPath" aria-hidden="true" />

      <path
        v-for="r in regionPaths"
        :key="r.id"
        :d="r.d"
        :class="['region-map__hit', { 'region-map__hit--selected': selectedRegion === r.id }]"
        tabindex="0"
        role="button"
        :aria-label="label(r.id)"
        :aria-pressed="selectedRegion === r.id"
        @mousemove="onMove(r.id, $event)"
        @mouseleave="hovered = null"
        @focus="onFocus(r.id)"
        @blur="hovered = null"
        @click="emit('select', r.id)"
        @keydown.enter.prevent="emit('select', r.id)"
        @keydown.space.prevent="emit('select', r.id)"
      />

      <g class="region-map__lanes" aria-hidden="true">
        <path v-for="l in lanePaths" :key="l.key" :d="l.d" />
      </g>

      <g class="region-map__hubs">
        <circle v-for="h in hubPoints" :key="h.id" :cx="h.x" :cy="h.y" r="4">
          <title>{{ h.name }} hub</title>
        </circle>
      </g>

      <g class="region-map__labels" aria-hidden="true">
        <text v-for="r in regionPaths" :key="r.id" :x="r.labelX" :y="r.labelY" text-anchor="middle">
          <tspan :x="r.labelX" dy="-0.2em" class="region-map__label-name">{{ byId.get(r.id)?.name }}</tspan>
          <tspan :x="r.labelX" dy="1.2em" class="region-map__label-value">
            {{ byId.get(r.id)?.onTimeRate.toFixed(1) }}%
          </tspan>
        </text>
      </g>
    </svg>

    <div v-if="hoveredRegion" class="region-map__tooltip" :style="tipStyle" role="tooltip">
      <div class="region-map__tooltip-title">{{ hoveredRegion.name }}</div>
      <div>On-time: <strong>{{ hoveredRegion.onTimeRate.toFixed(1) }}%</strong></div>
      <div>Loads delivered: <strong>{{ formatNumber(hoveredRegion.shipments) }}</strong></div>
      <div>Open exceptions: <strong>{{ hoveredRegion.openExceptions }}</strong></div>
    </div>

    <ul class="region-map__legend ff-caption text-muted" aria-label="Map legend">
      <li v-for="item in LEGEND" :key="item.status">
        <span class="region-map__swatch" :style="{ background: colors[STATUS_COLOR[item.status]] }" />
        {{ item.label }}
      </li>
      <li v-if="hubs.length">
        <span class="region-map__hub-key" />
        Hub
      </li>
      <li v-if="hubLanes.length">
        <span class="region-map__lane-key" />
        Lane
      </li>
    </ul>
  </div>
</template>

<style scoped>
.region-map {
  position: relative;
  width: 100%;
}

.region-map svg {
  display: block;
}

.region-map__states path {
  stroke: none;
  transition: fill-opacity 150ms ease;
}

.region-map__state-borders {
  fill: none;
  stroke: #fff;
  stroke-width: 0.5px;
  stroke-linejoin: round;
  pointer-events: none;
}

.region-map__region-borders {
  fill: none;
  stroke: rgba(var(--v-theme-on-surface), 0.55);
  stroke-width: 1.5px;
  stroke-linejoin: round;
  pointer-events: none;
}

.region-map__hit {
  fill: transparent;
  stroke: transparent;
  stroke-width: 2px;
  stroke-linejoin: round;
  cursor: pointer;
  outline: none;
}

.region-map__hit:hover {
  stroke: rgba(var(--v-theme-primary), 0.45);
}

.region-map__hit--selected,
.region-map__hit--selected:hover {
  stroke: rgb(var(--v-theme-primary));
}

/* Replace the global rectangular focus ring with an outline that follows the region's shape. */
.region-map__hit:focus-visible {
  outline: none;
  stroke: rgb(var(--v-theme-primary));
  stroke-width: 3px;
}

.region-map__lanes path {
  fill: none;
  stroke: rgb(var(--v-theme-accent));
  stroke-width: 1.5px;
  stroke-linecap: round;
  opacity: 0.9;
  pointer-events: none;
}

.region-map__hubs circle {
  fill: rgb(var(--v-theme-primary));
  stroke: #fff;
  stroke-width: 1.5px;
}

.region-map__labels text {
  fill: rgb(var(--v-theme-on-surface));
  stroke: #fff;
  stroke-width: 3px;
  stroke-linejoin: round;
  paint-order: stroke;
  pointer-events: none;
  font-size: 12px;
  line-height: 16px;
}

.region-map__label-name {
  font-weight: 600;
}

.region-map__label-value {
  font-weight: 500;
}

.region-map__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.region-map__legend li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.region-map__swatch {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  opacity: 0.85;
}

.region-map__hub-key {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
}

.region-map__lane-key {
  width: 16px;
  height: 2px;
  border-radius: 1px;
  background: rgb(var(--v-theme-accent));
}

.region-map__tooltip {
  position: absolute;
  transform: translate(-50%, calc(-100% - 12px));
  min-width: 168px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgb(var(--v-theme-primary));
  color: #fff;
  font-size: 12px;
  line-height: 18px;
  pointer-events: none;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(16, 24, 40, 0.18);
  z-index: 2;
}

.region-map__tooltip-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 2px;
}
</style>
