import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify, type ThemeDefinition } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

const fastforwardDark: ThemeDefinition = {
  dark: true,
  colors: {
    background: '#0F1217',
    surface: '#181C23',
    'surface-variant': '#222731',
    'on-background': '#E8EAED',
    'on-surface': '#E8EAED',
    'on-surface-variant': '#E8EAED',
    border: '#2A303B',
    muted: '#9AA3B2',
    primary: '#7C8CF8',
    success: '#4ADE80',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',
    'region-northeast': '#7C8CF8',
    'region-southeast': '#38BDF8',
    'region-midwest': '#A78BFA',
    'region-southwest': '#F472B6',
    'region-west': '#2DD4BF',
  },
  variables: {
    'border-color': '#2A303B',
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
    defaultTheme: 'fastforwardDark',
    themes: { fastforwardDark },
  },
})
