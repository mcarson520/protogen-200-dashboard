export type RegionId = 'northeast' | 'southeast' | 'midwest' | 'southwest' | 'west'

export type ExceptionType = 'Delayed' | 'Damaged' | 'Customs hold' | 'Missed pickup'

export type Severity = 'high' | 'medium' | 'low'

export type ExceptionStatus = 'New' | 'Investigating' | 'Awaiting carrier' | 'Awaiting customer'

export interface Meta {
  company: string
  /** ISO date, e.g. "2026-12-31" */
  dataAsOf: string
  /** On-time delivery target, in percent */
  onTimeTarget: number
  /** Minutes since the feed last refreshed (drives the "Live" label) */
  lastUpdatedMinutesAgo: number
}

export interface Region {
  id: RegionId
  name: string
}

export interface MonthlyMetric {
  /** "YYYY-MM" */
  month: string
  region: RegionId
  shipments: number
  onTime: number
  avgTransitDays: number
}

export interface OpenException {
  id: string
  shipmentId: string
  region: RegionId
  type: ExceptionType
  severity: Severity
  customer: string
  carrier: string
  /** ISO date, e.g. "2026-12-27" */
  openedDate: string
  status: ExceptionStatus
  owner: string
}

/** A lane is an origin → destination route; figures cover the last 30 days. */
export interface Lane {
  id: string
  origin: string
  destination: string
  region: RegionId
  carrier: string
  loads: number
  onTime: number
}

export interface MetricsData {
  meta: Meta
  regions: Region[]
  monthly: MonthlyMetric[]
  openExceptionsPriorMonth: Record<RegionId, number>
  loadsInTransit: Record<RegionId, number>
  exceptions: OpenException[]
  lanes: Lane[]
}
