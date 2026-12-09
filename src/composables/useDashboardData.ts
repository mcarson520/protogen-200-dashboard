import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import raw from '@/data/metrics.json'
import type { Lane, MetricsData, OpenException, Region, RegionId, Severity } from '@/types/metrics'
import { formatLongDate, formatNumber, formatSigned, parseIsoDate, type MetricFormat } from '@/utils/format'

const data = raw as MetricsData

export type RegionFilter = RegionId | 'all'
export type TrendDirection = 'up' | 'down' | 'flat'
export type CardStatus = 'default' | 'warning' | 'critical'
export type RegionStatus = 'on-track' | 'watch' | 'at-risk'

export interface PeriodOption {
  value: string
  title: string
  kind: 'year' | 'quarter' | 'month'
  start: number
  end: number
}

export interface Kpi {
  key: 'shipments' | 'onTime' | 'transit' | 'exceptions'
  label: string
  value: number
  format: MetricFormat
  icon: string
  caption: string
  higherIsBetter: boolean
  status: CardStatus
  statusLabel?: string
  trendDirection?: TrendDirection
  trendValue?: string
  trendLabel?: string
}

export interface VolumeSeries {
  id: RegionId
  name: string
  values: number[]
}

export interface RegionalRow {
  id: RegionId
  name: string
  shipments: number
  onTimeRate: number
  avgTransitDays: number
  openExceptions: number
  status: RegionStatus
}

export interface LaneRow extends Lane {
  name: string
  regionName: string
  onTimeRate: number
  status: RegionStatus
}

export interface ExceptionItem extends OpenException {
  regionName: string
  daysOpen: number
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WATCH_THRESHOLD = 92
const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 }
const DAY_MS = 24 * 60 * 60 * 1000
const TOP_LANES = 5

const months = [...new Set(data.monthly.map((r) => r.month))].sort()
const monthIndex = new Map(months.map((m, i) => [m, i]))
const lastMonth = months.length - 1
const year = months[0]?.slice(0, 4) ?? ''
const monthShort = (i: number) => MONTH_NAMES[Number(months[i]?.slice(5, 7)) - 1] ?? ''
const monthLabels = months.map((_, i) => monthShort(i))

const periodOptions: PeriodOption[] = [
  { value: 'year', title: `Full year ${year}`, kind: 'year', start: 0, end: lastMonth },
  ...[0, 1, 2, 3].map((q) => ({
    value: `q${q + 1}`,
    title: `Q${q + 1}`,
    kind: 'quarter' as const,
    start: q * 3,
    end: q * 3 + 2,
  })),
  ...months.map((_, i) => ({
    value: monthShort(i).toLowerCase(),
    title: `${monthShort(i)} ${year}`,
    kind: 'month' as const,
    start: i,
    end: i,
  })),
]

const DEFAULT_PERIOD = 'year'
const DEFAULT_REGION: RegionFilter = 'all'
const target = data.meta.onTimeTarget
const asOf = parseIsoDate(data.meta.dataAsOf)
const regionIds = new Set<string>(data.regions.map((r) => r.id))
const regionName = (id: RegionId) => data.regions.find((r) => r.id === id)?.name ?? id

interface Totals {
  shipments: number
  onTime: number
  transitDays: number
}

function totals(start: number, end: number, region: RegionFilter): Totals {
  const t: Totals = { shipments: 0, onTime: 0, transitDays: 0 }
  for (const row of data.monthly) {
    const i = monthIndex.get(row.month) ?? -1
    if (i < start || i > end) continue
    if (region !== 'all' && row.region !== region) continue
    t.shipments += row.shipments
    t.onTime += row.onTime
    t.transitDays += row.shipments * row.avgTransitDays
  }
  return t
}

// Rounded to the 1 decimal shown on screen so status/target checks agree with what users read.
const onTimeRate = (t: Totals) =>
  t.shipments ? Number(((t.onTime / t.shipments) * 100).toFixed(1)) : 0
const avgTransit = (t: Totals) => (t.shipments ? t.transitDays / t.shipments : 0)
const pctChange = (cur: number, prev: number) => (prev ? ((cur - prev) / prev) * 100 : 0)

function trend(diff: number, digits: number, suffix = '') {
  const rounded = Number(diff.toFixed(digits))
  const trendDirection: TrendDirection = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
  return { trendDirection, trendValue: formatSigned(rounded, digits, suffix) }
}

/** The same-length period right before the selected one (Full year compares last month vs the one before). */
function comparison(p: PeriodOption) {
  if (p.kind === 'year') {
    if (lastMonth < 1) return null
    return {
      current: [lastMonth, lastMonth] as const,
      previous: [lastMonth - 1, lastMonth - 1] as const,
      label: `${monthShort(lastMonth)} vs ${monthShort(lastMonth - 1)}`,
    }
  }
  const length = p.end - p.start + 1
  const prevStart = p.start - length
  if (prevStart < 0) return null
  return {
    current: [p.start, p.end] as const,
    previous: [prevStart, p.start - 1] as const,
    label: p.kind === 'quarter' ? `vs Q${p.start / 3}` : `vs ${monthShort(prevStart)}`,
  }
}

function regionStatus(rate: number): RegionStatus {
  if (rate >= target) return 'on-track'
  if (rate >= WATCH_THRESHOLD) return 'watch'
  return 'at-risk'
}

function onTimeStatus(rate: number): { status: CardStatus; statusLabel?: string } {
  const s = regionStatus(rate)
  if (s === 'watch') return { status: 'warning', statusLabel: 'Watch' }
  if (s === 'at-risk') return { status: 'critical', statusLabel: 'At risk' }
  return { status: 'default' }
}

export function useDashboardData() {
  const route = useRoute()
  const router = useRouter()

  const queryValue = (key: string) => {
    const v = route.query[key]
    return typeof v === 'string' ? v : undefined
  }

  function setFilters(next: { period: string; region: RegionFilter }) {
    const query: Record<string, string> = {}
    if (next.period !== DEFAULT_PERIOD) query.period = next.period
    if (next.region !== DEFAULT_REGION) query.region = next.region
    router.push({ query })
  }

  const period = computed<string>({
    get: () => {
      const v = queryValue('period')
      return v && periodOptions.some((p) => p.value === v) ? v : DEFAULT_PERIOD
    },
    set: (value) => setFilters({ period: value, region: region.value }),
  })

  const region = computed<RegionFilter>({
    get: () => {
      const v = queryValue('region')
      return v && regionIds.has(v) ? (v as RegionId) : DEFAULT_REGION
    },
    set: (value) => setFilters({ period: period.value, region: value }),
  })

  const isDefault = computed(() => period.value === DEFAULT_PERIOD && region.value === DEFAULT_REGION)
  const reset = () => setFilters({ period: DEFAULT_PERIOD, region: DEFAULT_REGION })

  const selectedPeriod = computed(
    () => periodOptions.find((p) => p.value === period.value) ?? periodOptions[0]!,
  )
  const activeRange = computed(() => ({ start: selectedPeriod.value.start, end: selectedPeriod.value.end }))
  const selectedRegionName = computed(() =>
    region.value === 'all' ? 'all regions' : regionName(region.value),
  )

  const regionExceptions = computed(() =>
    data.exceptions.filter((e) => region.value === 'all' || e.region === region.value),
  )
  const loadsInTransit = computed(() =>
    region.value === 'all'
      ? Object.values(data.loadsInTransit).reduce((s, n) => s + n, 0)
      : data.loadsInTransit[region.value],
  )

  const highSeverityCount = computed(
    () => regionExceptions.value.filter((e) => e.severity === 'high').length,
  )

  const kpis = computed<Kpi[]>(() => {
    const p = selectedPeriod.value
    const r = region.value
    const cur = totals(p.start, p.end, r)
    const cmp = comparison(p)
    const a = cmp && totals(cmp.current[0], cmp.current[1], r)
    const b = cmp && totals(cmp.previous[0], cmp.previous[1], r)
    const withTrend = (t: ReturnType<typeof trend> | null) =>
      t && cmp ? { ...t, trendLabel: cmp.label } : {}

    const rate = onTimeRate(cur)
    const openCount = regionExceptions.value.length
    const priorCount =
      r === 'all'
        ? Object.values(data.openExceptionsPriorMonth).reduce((s, n) => s + n, 0)
        : data.openExceptionsPriorMonth[r]

    return [
      {
        key: 'shipments',
        label: 'Loads delivered',
        value: cur.shipments,
        format: 'number',
        icon: 'mdi-package-variant',
        caption: `${formatNumber(loadsInTransit.value)} loads in transit now`,
        higherIsBetter: true,
        status: 'default',
        ...withTrend(a && b && trend(pctChange(a.shipments, b.shipments), 1, '%')),
      },
      {
        key: 'onTime',
        label: 'On-time delivery rate',
        value: rate,
        format: 'percent',
        icon: 'mdi-truck-fast',
        caption: `Target ${target}%`,
        higherIsBetter: true,
        ...onTimeStatus(rate),
        ...withTrend(a && b && trend(onTimeRate(a) - onTimeRate(b), 1, ' pts')),
      },
      {
        key: 'transit',
        label: 'Avg. transit time',
        value: avgTransit(cur),
        format: 'days',
        icon: 'mdi-map-marker-path',
        caption: 'Pickup to delivery',
        higherIsBetter: false,
        status: 'default',
        ...withTrend(a && b && trend(pctChange(avgTransit(a), avgTransit(b)), 1, '%')),
      },
      {
        key: 'exceptions',
        label: 'Open exceptions',
        value: openCount,
        format: 'count',
        icon: 'mdi-alert-circle-outline',
        caption: `${highSeverityCount.value} high severity`,
        higherIsBetter: false,
        status: 'default',
        ...trend(openCount - priorCount, 0),
        trendLabel: 'vs last month',
      },
    ]
  })

  const volumeSeries = computed<VolumeSeries[]>(() => {
    const list: Region[] =
      region.value === 'all' ? data.regions : data.regions.filter((r) => r.id === region.value)
    return list.map((r) => ({
      id: r.id,
      name: r.name,
      values: months.map((_, i) => totals(i, i, r.id).shipments),
    }))
  })

  const onTimeByMonth = computed(() =>
    months.map((_, i) => Number(onTimeRate(totals(i, i, region.value)).toFixed(1))),
  )

  const regionalRows = computed<RegionalRow[]>(() => {
    const p = selectedPeriod.value
    return data.regions
      .map((r) => {
        const t = totals(p.start, p.end, r.id)
        const rate = onTimeRate(t)
        return {
          id: r.id,
          name: r.name,
          shipments: t.shipments,
          onTimeRate: rate,
          avgTransitDays: avgTransit(t),
          openExceptions: data.exceptions.filter((e) => e.region === r.id).length,
          status: regionStatus(rate),
        }
      })
      .sort((x, y) => x.onTimeRate - y.onTimeRate)
  })

  const exceptions = computed<ExceptionItem[]>(() =>
    regionExceptions.value
      .map((e) => ({
        ...e,
        regionName: regionName(e.region),
        daysOpen: Math.max(0, Math.round((asOf.getTime() - parseIsoDate(e.openedDate).getTime()) / DAY_MS)),
      }))
      .sort(
        (x, y) =>
          SEVERITY_RANK[x.severity] - SEVERITY_RANK[y.severity] ||
          x.openedDate.localeCompare(y.openedDate),
      ),
  )

  // Lanes are a rolling 30-day snapshot, so (like exceptions) they ignore the Period filter.
  const delayedLanes = computed<LaneRow[]>(() =>
    data.lanes
      .filter((l) => region.value === 'all' || l.region === region.value)
      .map((l) => {
        const rate = Number(((l.onTime / l.loads) * 100).toFixed(1))
        return {
          ...l,
          name: `${l.origin} → ${l.destination}`,
          regionName: regionName(l.region),
          onTimeRate: rate,
          status: regionStatus(rate),
        }
      })
      .sort((a, b) => a.onTimeRate - b.onTimeRate)
      .slice(0, TOP_LANES),
  )

  const lastUpdatedLabel = `Live · updated ${data.meta.lastUpdatedMinutesAgo} min ago`

  return {
    meta: data.meta,
    lastUpdatedLabel,
    dataAsOfLabel: formatLongDate(data.meta.dataAsOf),
    regions: data.regions,
    periodOptions,
    monthLabels,
    onTimeTarget: target,
    period,
    region,
    isDefault,
    reset,
    selectedPeriod,
    activeRange,
    selectedRegionName,
    kpis,
    volumeSeries,
    onTimeByMonth,
    regionalRows,
    exceptions,
    highSeverityCount,
    delayedLanes,
    loadsInTransit,
  }
}
