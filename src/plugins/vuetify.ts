import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify, type ThemeDefinition } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

// Status/accent colors are used as-is for fills, dots, bars and lines.
// The matching "-text" tokens are darker shades of the same hue that pass
// WCAG AA (≥ 4.5:1) for small text on white and on 12% tinted backgrounds.
const fastforwardLight: ThemeDefinition = {
  dark: false,
  colors: {
    background: '#F5F6F8',
    surface: '#FFFFFF',
    'surface-variant': '#EEF1F4',
    'on-background': '#1C2530',
    'on-surface': '#1C2530',
    'on-surface-variant': '#1C2530',
    border: '#E2E5EA',
    muted: '#5B6675',
    primary: '#0B2545',
    'on-primary': '#FFFFFF',
    accent: '#F26B1D',
    'on-accent': '#0B2545',
    'accent-text': '#B5470A',
    success: '#1E8E5A',
    'on-success': '#FFFFFF',
    'success-text': '#167347',
    warning: '#E0A100',
    'on-warning': '#1C2530',
    'warning-text': '#8A6300',
    error: '#C8372D',
    'on-error': '#FFFFFF',
    'error-text': '#A8281F',
    info: '#2F80ED',
    'info-text': '#1A5FBF',
    // Blues/grays only, so region colors never read as status (green/amber/red) or accent (orange).
    // Ordered so each pair of neighbors in the stacked bar is ≥ 3:1 apart.
    'region-northeast': '#2F80ED',
    'region-southeast': '#0B2545',
    'region-midwest': '#9CC3F5',
    'region-southwest': '#5B6675',
    'region-west': '#B4BDC9',
  },
  variables: {
    'border-color': '#E2E5EA',
    'border-opacity': 1,
    'hover-opacity': 0.04,
    'high-emphasis-opacity': 1,
    'medium-emphasis-opacity': 0.72,
  },
}

export default createVuetify({
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
  theme: {
    defaultTheme: 'fastforwardLight',
    themes: { fastforwardLight },
  },
})
