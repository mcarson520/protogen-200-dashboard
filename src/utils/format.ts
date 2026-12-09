const MINUS = '\u2212'

export type MetricFormat = 'number' | 'percent' | 'days' | 'count'

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

export function formatValue(value: number, format: MetricFormat): string {
  switch (format) {
    case 'percent':
      return `${value.toFixed(1)}%`
    case 'days':
      return `${value.toFixed(1)} days`
    default:
      return formatNumber(value)
  }
}

/** "+4.2%", "−0.8 pts", "−6" — always carries an explicit sign. */
export function formatSigned(value: number, digits: number, suffix = ''): string {
  const sign = value > 0 ? '+' : value < 0 ? MINUS : ''
  return `${sign}${Math.abs(value).toFixed(digits)}${suffix}`
}

export function formatThousands(value: number): string {
  return value === 0 ? '0' : `${Math.round(value / 1000)}K`
}

export function parseIsoDate(iso: string): Date {
  const [y = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatLongDate(iso: string): string {
  return parseIsoDate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}
