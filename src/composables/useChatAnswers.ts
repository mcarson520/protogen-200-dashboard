import { computed } from 'vue'
import type { RegionId } from '@/types/metrics'
import type { Kpi, RegionalRow, useDashboardData } from '@/composables/useDashboardData'
import { formatNumber } from '@/utils/format'

type Dashboard = ReturnType<typeof useDashboardData>
type RankMetric = 'onTime' | 'transit' | 'volume' | 'exceptions'

const STATUS_LABEL = { 'on-track': 'on track', watch: 'on watch', 'at-risk': 'at risk' } as const

const pct = (v: number) => `${v.toFixed(1)}%`
const days = (v: number) => `${v.toFixed(1)} days`
const has = (q: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`).test(q))

function listJoin(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

export const CHAT_SUGGESTIONS = [
  'Which region is at risk?',
  'How is on-time delivery trending?',
  'Summarize open exceptions',
  'Which region performs best?',
]

/**
 * Local, rule-based "assistant": matches keywords in a question and builds an answer
 * from the dashboard's already-filtered data (current Period + Region). No network calls.
 */
export function useChatAnswers(dash: Dashboard) {
  const year = dash.meta.dataAsOf.slice(0, 4)

  const periodPhrase = computed(() => {
    const p = dash.selectedPeriod.value
    if (p.kind === 'year') return `in ${year}`
    if (p.kind === 'quarter') return `in ${p.title} ${year}`
    return `in ${p.title}`
  })

  const regionPhrase = computed(() =>
    dash.region.value === 'all' ? 'across all regions' : `in ${dash.selectedRegionName.value}`,
  )

  const contextLabel = computed(
    () =>
      `Answering for ${dash.selectedPeriod.value.title} · ${
        dash.region.value === 'all' ? 'All regions' : dash.selectedRegionName.value
      }`,
  )

  const kpi = (key: Kpi['key']) => dash.kpis.value.find((k) => k.key === key)!
  const trendText = (k: Kpi) => (k.trendValue ? ` (${k.trendValue} ${k.trendLabel})` : '')
  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

  const monthsInRange = () => {
    const { start, end } = dash.activeRange.value
    return dash.monthLabels.slice(start, end + 1).map((label, i) => ({ label, index: start + i }))
  }

  const filterNote = (rows: RegionalRow[]) => {
    if (dash.region.value === 'all') return ''
    const row = rows.find((r) => r.id === dash.region.value)
    return row
      ? `\n\nYour Region filter is set to ${row.name}, which is ${STATUS_LABEL[row.status]} at ${pct(row.onTimeRate)} on time.`
      : ''
  }

  function onTimeAnswer(): string {
    const k = kpi('onTime')
    const target = dash.onTimeTarget
    const gap = k.value - target
    let text = `On-time delivery ${regionPhrase.value} ${periodPhrase.value} is ${pct(k.value)}${trendText(k)}. `
    text +=
      gap >= 0
        ? `That's at or above the ${target}% target.`
        : `That's ${Math.abs(gap).toFixed(1)} pts below the ${target}% target.`

    const months = monthsInRange()
    if (months.length > 1) {
      const values = months.map((m) => ({ ...m, value: dash.onTimeByMonth.value[m.index] ?? 0 }))
      const first = values[0]!
      const last = values[values.length - 1]!
      const low = values.reduce((a, b) => (b.value < a.value ? b : a))
      const high = values.reduce((a, b) => (b.value > a.value ? b : a))
      const direction = last.value > first.value ? 'up' : last.value < first.value ? 'down' : 'flat'
      text += `\n\nTrend: ${direction} from ${pct(first.value)} in ${first.label} to ${pct(last.value)} in ${last.label}. Best month was ${high.label} (${pct(high.value)}), weakest was ${low.label} (${pct(low.value)}).`
    }
    return text
  }

  function volumeAnswer(): string {
    const k = kpi('shipments')
    let text = `${capitalize(regionPhrase.value)}, we delivered ${formatNumber(k.value)} loads ${periodPhrase.value}${trendText(k)}.`
    const months = monthsInRange()
    if (months.length > 1) {
      const totals = months.map((m) => ({
        label: m.label,
        value: dash.volumeSeries.value.reduce((sum, s) => sum + (s.values[m.index] ?? 0), 0),
      }))
      const peak = totals.reduce((a, b) => (b.value > a.value ? b : a))
      text += ` Volume peaked in ${peak.label} at ${formatNumber(peak.value)}.`
    }
    if (dash.region.value === 'all') {
      const top = [...dash.regionalRows.value].sort((a, b) => b.shipments - a.shipments)[0]
      if (top) text += ` ${top.name} moved the most freight (${formatNumber(top.shipments)} loads).`
    }
    text += ` ${formatNumber(dash.loadsInTransit.value)} loads are in transit right now.`
    return text
  }

  function transitAnswer(): string {
    const k = kpi('transit')
    const rows = [...dash.regionalRows.value].sort((a, b) => a.avgTransitDays - b.avgTransitDays)
    const fastest = rows[0]
    const slowest = rows[rows.length - 1]
    let text = `Average transit time ${regionPhrase.value} ${periodPhrase.value} is ${days(k.value)}${trendText(k)}.`
    if (fastest && slowest) {
      text += ` Fastest region is ${fastest.name} (${days(fastest.avgTransitDays)}); slowest is ${slowest.name} (${days(slowest.avgTransitDays)}).`
    }
    return text
  }

  function exceptionsAnswer(): string {
    const list = dash.exceptions.value
    const where = dash.region.value === 'all' ? '' : ` in ${dash.selectedRegionName.value}`
    if (list.length === 0) return `Good news: there are no open exceptions${where} right now.`

    const high = list.filter((e) => e.severity === 'high')
    const byType = new Map<string, number>()
    for (const e of list) byType.set(e.type, (byType.get(e.type) ?? 0) + 1)
    const topTypes = [...byType.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)

    let text = `There are ${list.length} open exceptions${where}, ${high.length} of them high severity.`
    text += ` Most common: ${listJoin(topTypes.map(([t, n]) => `${t} (${n})`))}.`
    if (dash.region.value === 'all') {
      const most = [...dash.regionalRows.value].sort((a, b) => b.openExceptions - a.openExceptions)[0]
      if (most) text += ` ${most.name} has the most (${most.openExceptions}).`
    }
    const oldestHigh = high[0]
    if (oldestHigh) {
      text += `\n\nOldest high-severity issue: ${oldestHigh.type} for ${oldestHigh.customer} (${oldestHigh.regionName}), open ${oldestHigh.daysOpen} days, owned by ${oldestHigh.owner}.`
    }
    text += `\n\nNote: exceptions are a live snapshot, so the Period filter doesn't apply.`
    return text
  }

  function rankAnswer(direction: 'best' | 'worst', metric: RankMetric): string {
    const rows = [...dash.regionalRows.value]
    const config: Record<RankMetric, { name: string; value: (r: RegionalRow) => number; fmt: (r: RegionalRow) => string; higherIsBetter: boolean }> = {
      onTime: { name: 'on-time delivery', value: (r) => r.onTimeRate, fmt: (r) => pct(r.onTimeRate), higherIsBetter: true },
      transit: { name: 'transit time', value: (r) => r.avgTransitDays, fmt: (r) => days(r.avgTransitDays), higherIsBetter: false },
      volume: { name: 'load volume', value: (r) => r.shipments, fmt: (r) => `${formatNumber(r.shipments)} loads`, higherIsBetter: true },
      exceptions: { name: 'open exceptions', value: (r) => r.openExceptions, fmt: (r) => `${r.openExceptions} open exceptions`, higherIsBetter: false },
    }
    const c = config[metric]
    const bestFirst = (a: RegionalRow, b: RegionalRow) =>
      c.higherIsBetter ? c.value(b) - c.value(a) : c.value(a) - c.value(b)
    rows.sort(direction === 'best' ? bestFirst : (a, b) => bestFirst(b, a))
    const [first, second] = rows
    if (!first) return fallbackAnswer()
    const when = metric === 'exceptions' ? 'right now' : periodPhrase.value
    let text = `${first.name} ${direction === 'best' ? 'performs best' : 'performs worst'} on ${c.name} ${when}, with ${c.fmt(first)}.`
    if (second) text += ` ${direction === 'best' ? 'Next best' : 'Next'} is ${second.name} (${c.fmt(second)}).`
    return text + filterNote(dash.regionalRows.value)
  }

  function riskAnswer(): string {
    const rows = dash.regionalRows.value
    const atRisk = rows.filter((r) => r.status === 'at-risk')
    const watch = rows.filter((r) => r.status === 'watch')
    let text: string
    if (atRisk.length) {
      text = `${listJoin(atRisk.map((r) => `${r.name} (${pct(r.onTimeRate)} on time, ${r.openExceptions} open exceptions)`))} ${atRisk.length > 1 ? 'are' : 'is'} at risk ${periodPhrase.value}, below the 92% at-risk line.`
    } else {
      const lowest = rows[0]
      text = `No region is at risk ${periodPhrase.value}.${lowest ? ` The lowest on-time rate is ${lowest.name} at ${pct(lowest.onTimeRate)}.` : ''}`
    }
    if (watch.length) {
      text += ` ${listJoin(watch.map((r) => `${r.name} (${pct(r.onTimeRate)})`))} ${watch.length > 1 ? 'are' : 'is'} on watch, below the ${dash.onTimeTarget}% target.`
    }
    return text + filterNote(rows)
  }

  function regionAnswer(id: RegionId): string {
    const row = dash.regionalRows.value.find((r) => r.id === id)
    if (!row) return fallbackAnswer()
    return `${row.name} ${periodPhrase.value}: ${formatNumber(row.shipments)} loads delivered, ${pct(row.onTimeRate)} on time (${STATUS_LABEL[row.status]}), ${days(row.avgTransitDays)} average transit, and ${row.openExceptions} open exceptions.`
  }

  function overviewAnswer(): string {
    const s = kpi('shipments')
    const o = kpi('onTime')
    const t = kpi('transit')
    const e = kpi('exceptions')
    return `Here's the snapshot ${regionPhrase.value} ${periodPhrase.value}: ${formatNumber(s.value)} loads delivered, ${pct(o.value)} on time (target ${dash.onTimeTarget}%), ${days(t.value)} average transit, and ${e.value} open exceptions.`
  }

  function lanesAnswer(): string {
    const lanes = dash.delayedLanes.value
    const where = dash.region.value === 'all' ? '' : ` in ${dash.selectedRegionName.value}`
    if (lanes.length === 0) return `There are no tracked lanes${where}.`
    const lines = lanes.map((l, i) => `${i + 1}. ${l.name}: ${pct(l.onTimeRate)} on time (${l.carrier}, ${formatNumber(l.loads)} loads)`)
    return `Most delayed lanes${where} over the last 30 days:\n${lines.join('\n')}`
  }

  function fallbackAnswer(): string {
    return [
      "I'm not sure how to answer that one yet. I can help with questions like:",
      '• Which region is at risk?',
      '• How is on-time delivery trending?',
      "• What's our load volume?",
      '• Which lanes are most delayed?',
      '• How is transit time looking?',
      '• Summarize open exceptions',
      '• Which region performs best (or worst)?',
      '• How is the West region doing?',
    ].join('\n')
  }

  function detectMetric(q: string): RankMetric | null {
    if (has(q, ['exception', 'issue', 'problem', 'incident'])) return 'exceptions'
    if (has(q, ['on time', 'ontime', 'late\\b', 'delay', 'delivery rate', 'otd'])) return 'onTime'
    if (has(q, ['transit', 'speed', 'fast\\b', 'faster', 'fastest', 'slow', 'days'])) return 'transit'
    if (has(q, ['volume', 'shipment', 'load', 'freight', 'busiest', 'moved'])) return 'volume'
    return null
  }

  function answer(question: string): string {
    const q = question.toLowerCase().replace(/[-–]/g, ' ')
    const metric = detectMetric(q)
    const mentioned = dash.regions.filter((r) => new RegExp(`\\b${r.name.toLowerCase()}\\b`).test(q))

    if (has(q, ['lane', 'route', 'corridor'])) return lanesAnswer()
    if (has(q, ['best', 'top\\b', 'strongest', 'leading', 'star\\b'])) return rankAnswer('best', metric ?? 'onTime')
    if (has(q, ['worst', 'weakest', 'lowest', 'bottom'])) return rankAnswer('worst', metric ?? 'onTime')
    if (has(q, ['risk', 'struggl', 'trouble', 'concern', 'fire'])) return riskAnswer()
    if (mentioned.length === 1) return regionAnswer(mentioned[0]!.id)
    if (mentioned.length > 1) return mentioned.map((r) => regionAnswer(r.id)).join('\n\n')
    if (metric === 'exceptions') return exceptionsAnswer()
    if (metric === 'onTime' || has(q, ['trend', 'target'])) return onTimeAnswer()
    if (metric === 'volume') return volumeAnswer()
    if (metric === 'transit') return transitAnswer()
    if (has(q, ['summar', 'overview', 'how are we', 'how is it going', 'status', 'kpi'])) return overviewAnswer()
    return fallbackAnswer()
  }

  const welcome =
    "Hi! I'm your FastForward assistant. Ask me about load volume, on-time delivery, transit time, delayed lanes, open exceptions, or how a region is doing. My answers follow the Period and Region filters on the dashboard."

  return { answer, contextLabel, welcome, suggestions: CHAT_SUGGESTIONS }
}
