export type RegionId = 'northeast' | 'southeast' | 'midwest' | 'southwest' | 'west'

export type ExceptionType =
  | 'Weather delay'
  | 'Carrier capacity'
  | 'Damaged freight'
  | 'Missed pickup'
  | 'Address issue'
  | 'Customs hold'
  | 'Equipment failure'

export type Severity = 'high' | 'medium' | 'low'

export type ExceptionStatus = 'New' | 'Investigating' | 'Awaiting carrier' | 'Awaiting customer'

export interface Meta {
  company: string
  /** ISO date, e.g. "2026-12-31" */
  dataAsOf: string
  /** On-time delivery target, in percent */
  onTimeTarget: number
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
  /** ISO date, e.g. "2026-12-27" */
  openedDate: string
  status: ExceptionStatus
  owner: string
}

export interface MetricsData {
  meta: Meta
  regions: Region[]
  monthly: MonthlyMetric[]
  openExceptionsPriorMonth: Record<RegionId, number>
  exceptions: OpenException[]
}
