import type { RegionId } from '@/types/metrics'

/** Which US states (postal codes) belong to each operating region. */
export const REGION_STATES: Record<RegionId, string[]> = {
  northeast: ['ME', 'NH', 'VT', 'MA', 'RI', 'CT', 'NY', 'NJ', 'PA', 'DE', 'MD', 'DC'],
  southeast: ['VA', 'WV', 'KY', 'TN', 'NC', 'SC', 'GA', 'FL', 'AL', 'MS', 'AR', 'LA'],
  midwest: ['OH', 'MI', 'IN', 'IL', 'WI', 'MN', 'IA', 'MO', 'ND', 'SD', 'NE', 'KS'],
  southwest: ['TX', 'OK', 'NM', 'AZ'],
  west: ['CA', 'NV', 'UT', 'CO', 'WY', 'MT', 'ID', 'OR', 'WA', 'AK', 'HI'],
}

/** us-atlas identifies states by FIPS code; this maps postal code → FIPS. */
export const STATE_FIPS: Record<string, string> = {
  AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06', CO: '08', CT: '09', DE: '10', DC: '11',
  FL: '12', GA: '13', HI: '15', ID: '16', IL: '17', IN: '18', IA: '19', KS: '20', KY: '21',
  LA: '22', ME: '23', MD: '24', MA: '25', MI: '26', MN: '27', MS: '28', MO: '29', MT: '30',
  NE: '31', NV: '32', NH: '33', NJ: '34', NM: '35', NY: '36', NC: '37', ND: '38', OH: '39',
  OK: '40', OR: '41', PA: '42', RI: '44', SC: '45', SD: '46', TN: '47', TX: '48', UT: '49',
  VT: '50', VA: '51', WA: '53', WV: '54', WI: '55', WY: '56',
}

/** FIPS code → region, derived from REGION_STATES. */
export const REGION_BY_FIPS: Record<string, RegionId> = Object.fromEntries(
  (Object.entries(REGION_STATES) as [RegionId, string[]][]).flatMap(([region, states]) =>
    states.map((s) => [STATE_FIPS[s]!, region]),
  ),
)

/** States left out when placing a region's label, so AK/HI don't pull the West label into the ocean. */
export const LABEL_EXCLUDED_STATES = ['AK', 'HI']

/**
 * Nudges a region label away from its geometric center, as a fraction of map width/height,
 * so it doesn't sit on top of a hub (e.g. Southeast's center is right on Atlanta).
 */
export const LABEL_OFFSETS: Partial<Record<RegionId, [number, number]>> = {
  southeast: [-0.05, 0.07],
}

export interface Hub {
  id: string
  name: string
  /** [longitude, latitude] */
  coordinates: [number, number]
}

export const HUBS: Hub[] = [
  { id: 'chi', name: 'Chicago', coordinates: [-87.63, 41.88] },
  { id: 'atl', name: 'Atlanta', coordinates: [-84.39, 33.75] },
  { id: 'dal', name: 'Dallas', coordinates: [-96.8, 32.78] },
  { id: 'lax', name: 'Los Angeles', coordinates: [-118.24, 34.05] },
  { id: 'ewr', name: 'Newark', coordinates: [-74.17, 40.74] },
  { id: 'den', name: 'Denver', coordinates: [-104.99, 39.74] },
]

/** Main hub-to-hub lanes drawn on the map. */
export const HUB_LANES: [string, string][] = [
  ['chi', 'ewr'],
  ['chi', 'den'],
  ['chi', 'atl'],
  ['atl', 'ewr'],
  ['atl', 'dal'],
  ['dal', 'lax'],
  ['den', 'lax'],
]
