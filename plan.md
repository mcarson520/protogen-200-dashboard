# FastForward Logistics — Operations Dashboard Brief

> **For Copilot:** This file is the design spec for this project. Read all of it before you write or change code. When something here conflicts with what is already in the repo, follow this brief. When something is not covered here, pick the simplest option and tell me what you chose. Do not add features, libraries, or pages that are not described here.

---

## 1. Summary

**Client:** FastForward Logistics (fictional), a mid-size freight and supply chain company running truckload and LTL (less-than-truckload) shipments across five US regions.

**Problem:** The operations team tracks everything in spreadsheets. Leadership meetings start with people reading numbers off different files, and nobody agrees on which number is current.

**Primary user:** The VP of Operations. She pulls this up on a shared screen (laptop on a conference room display, usually 1440–1920px wide) during the weekly leadership meeting. Secondary users are regional ops managers who look at it on their own laptops.

**The job of this dashboard:** In under 10 seconds, answer four questions:
1. **How much did we move?** (shipment volume)
2. **Did we deliver on time?** (on-time delivery rate)
3. **Which regions are doing well or struggling?** (regional performance)
4. **What is on fire right now?** (open exceptions)

**What this is:** A single-screen, read-only prototype using mock data. No login, no editing, no backend.

**Success looks like:** The VP can filter to a region and a time period and immediately see whether things are getting better or worse, without anyone explaining the screen.

---

## 2. Current state (what already exists)

The repo already has a working dashboard shell deployed on Vercel. It is a dark-themed layout with:
- A header bar with a "My Dashboard" title and an "All months" dropdown
- A row of 4 metric cards (currently Revenue, Visitors, Conversion rate, Orders)
- Two side-by-side charts and one full-width chart below

**Keep:** the dark theme, the overall card look (rounded dark cards on a darker background), the chart library already installed, and the general header-then-cards-then-charts structure.

**Replace:** all the e-commerce content (revenue, visitors, conversion, orders) with the FastForward logistics content defined below. Rename "My Dashboard" to the FastForward header described in Layout.

---

## 3. Tech

- **Framework:** Vue 3 + Vite + TypeScript + Vue Router (already set up)
- **Component library:** Vuetify 3, with Material Design Icons (`@mdi/font`)
- **Charts:** Keep the chart library already in the project. Do not add a second one.
- **Data:** A local JSON file at `src/data/metrics.json`. No API calls, no database.
- **State:** Plain Vue (`ref`, `computed`). Do **not** add Pinia or any other state library.
- **Do not add:** testing libraries, ESLint, Prettier, JSX, a backend, authentication, or extra routes.
- **Hosting:** Vercel. The build (`npm run build`) must pass with no TypeScript errors.

### Suggested file structure
```
src/
  data/
    metrics.json              ← all mock data
  types/
    metrics.ts                ← TypeScript types matching metrics.json
  composables/
    useDashboardData.ts       ← ALL filtering and math lives here, in one place
  components/
    AppHeader.vue
    FilterBar.vue
    MetricCard.vue            ← the reusable card (see Section 6)
    ShipmentVolumeChart.vue
    OnTimeRateChart.vue
    RegionalPerformanceTable.vue
    ExceptionsPanel.vue
  views/
    DashboardView.vue         ← assembles everything
```
Components should only *display* data. They receive data through props and should not do their own filtering or calculations.

---

## 4. Data

### 4.1 Metric definitions

| Metric | Plain-language definition | How it's calculated | Format | Better when |
|---|---|---|---|---|
| **Total shipments** | Number of shipments delivered in the selected period | Sum of `shipments` for the filtered months and regions | `48,215` (comma separator, no decimals) | Higher |
| **On-time delivery rate** | Share of shipments that arrived on or before the promised date | Sum of `onTime` ÷ sum of `shipments` × 100 | `93.4%` (1 decimal) | Higher. **Target is 95%.** |
| **Avg. transit time** | Average days from pickup to delivery | Shipment-weighted average of `avgTransitDays` | `2.8 days` (1 decimal) | Lower |
| **Open exceptions** | Shipment problems not yet resolved (delays, damage, customs holds, etc.) | Count of rows in `exceptions` matching the region filter (exceptions are a "right now" snapshot and **ignore the date filter**) | `37` | Lower |

### 4.2 Trend (the small "vs last period" line on each card)
- Compare the **selected period** against the **same-length period right before it**. Example: if Q3 is selected, compare Q3 to Q2. If a single month is selected, compare to the prior month. If "Full year" is selected, compare the last month (Dec) to the month before (Nov).
- If there is no earlier period in the data (e.g. Jan or Q1), hide the trend line on the card. Don't show "0%" or "N/A."
- Shipments and transit time: show **percent change** (`+4.2%`).
- On-time rate: show **percentage-point change** (`+1.3 pts`), because a percent of a percent is confusing.
- Open exceptions: compare against `openExceptionsPriorMonth` and show the **count difference** (`−6`).

### 4.3 Shape of `src/data/metrics.json`

```json
{
  "meta": {
    "company": "FastForward Logistics",
    "dataAsOf": "2026-12-31",
    "onTimeTarget": 95
  },
  "regions": [
    { "id": "northeast", "name": "Northeast" },
    { "id": "southeast", "name": "Southeast" },
    { "id": "midwest",   "name": "Midwest" },
    { "id": "southwest", "name": "Southwest" },
    { "id": "west",      "name": "West" }
  ],
  "monthly": [
    {
      "month": "2026-01",
      "region": "northeast",
      "shipments": 9840,
      "onTime": 8955,
      "avgTransitDays": 2.9
    }
    // one row per month per region → 12 months × 5 regions = 60 rows
  ],
  "openExceptionsPriorMonth": {
    "northeast": 9, "southeast": 7, "midwest": 8, "southwest": 6, "west": 10
  },
  "exceptions": [
    {
      "id": "EX-10482",
      "shipmentId": "FF-2026-884213",
      "region": "midwest",
      "type": "Weather delay",
      "severity": "high",
      "customer": "Northline Grocers",
      "openedDate": "2026-12-27",
      "status": "Investigating",
      "owner": "R. Patel"
    }
    // 30–40 rows total
  ]
}
```

### 4.4 Rules for making the numbers realistic
- **Time span:** Jan 2026 through Dec 2026 (12 months).
- **Shipments per region per month:** between **6,000 and 14,000**. Company total should land around **45,000–60,000 per month**.
- **Region personalities** (so the regional view tells a story):
  - **Northeast:** high volume, slightly slower transit (congestion), on-time ~92–94%
  - **Southeast:** steady and reliable, on-time ~94–96%
  - **Midwest:** big winter dip in on-time (Jan–Feb as low as ~87%), otherwise ~93–95%
  - **Southwest:** smallest volume, fastest transit, on-time ~95–97% (the "star")
  - **West:** high volume, port-related delays, on-time ~90–93% (the "problem child," most open exceptions)
- **Seasonality:** volume dips in Jan–Feb, climbs through summer, and peaks Oct–Dec (holiday freight). December is the highest month. On-time rate dips slightly in December because of peak volume.
- **On-time rate overall:** between **88% and 97%** for any single region-month. Company-wide yearly average around **93–94%** (just under the 95% target, so there's something to talk about).
- **Avg. transit days:** between **1.8 and 4.0**.
- `onTime` must always be less than `shipments`, and should be a whole number.
- **Exceptions:**
  - `type` is one of: `Weather delay`, `Carrier capacity`, `Damaged freight`, `Missed pickup`, `Address issue`, `Customs hold`, `Equipment failure`
  - `severity` is one of: `high`, `medium`, `low` (roughly 20% high, 45% medium, 35% low)
  - `status` is one of: `New`, `Investigating`, `Awaiting carrier`, `Awaiting customer`
  - `openedDate` between Dec 1 and Dec 31, 2026
  - West should have the most open exceptions; Southwest the fewest
  - Customer names must be **made up** and sound like plausible businesses (e.g. "Harbor Point Furniture," "Summit Medical Supply"). Owner names use first initial + last name.
- **No real companies, people, or client data anywhere.**

---

## 5. Layout

Desktop-first. Designed at **1440px wide**, must still look good at 1920px and hold together down to 1024px. Mobile is a nice-to-have, not required (see Section 10).

Max content width **1440px**, centered. Page padding **32px** left/right, **24px** top. Gap between all cards and rows: **24px**. Uses the Vuetify 12-column grid (`v-container` / `v-row` / `v-col`).

```
┌──────────────────────────────────────────────────────────────────────┐
│  [logo] FastForward Logistics · Operations Overview    Data as of …  │  ← App bar (64px)
├──────────────────────────────────────────────────────────────────────┤
│  Period: [ Full year 2026 ▾ ]   Region: (All)(NE)(SE)(MW)(SW)(W)  ⟲  │  ← Filter bar
├────────────────┬────────────────┬────────────────┬───────────────────┤
│ Total          │ On-time        │ Avg. transit   │ Open              │
│ shipments      │ delivery rate  │ time           │ exceptions        │  ← 4 MetricCards
│ 612,480        │ 93.4%          │ 2.8 days       │ 37                │     (3 cols each)
│ ↑ 4.2% vs prev │ ↓ 0.8 pts      │ ↓ 3.1%         │ ↓ 6               │
├────────────────┴───────────────┬┴────────────────┴───────────────────┤
│ Shipment volume by month       │ On-time delivery rate               │  ← Charts row
│ (stacked bars by region)       │ (line + dashed 95% target line)     │     7 cols / 5 cols
│                                │                                     │
├────────────────────────────────┼─────────────────────────────────────┤
│ Regional performance           │ Open exceptions                     │  ← Detail row
│ (table, 5 rows)                │ (list, sorted by severity)          │     7 cols / 5 cols
└────────────────────────────────┴─────────────────────────────────────┘
```

### 5.1 App bar
- Height 64px, flat (no shadow), 1px bottom border in the border color.
- Left: a truck or route icon (`mdi-truck-fast-outline`) in the primary color, then **"FastForward Logistics"** (title style), a thin divider dot, then **"Operations Overview"** in secondary text color.
- Right: **"Data as of Dec 31, 2026"** in caption style, secondary text color. Value comes from `meta.dataAsOf`.

### 5.2 Filter bar
- Sits directly under the app bar, inside the content area (not a card, no background).
- Left: **Period** dropdown. Then **Region** chip group. Far right: a **"Reset filters"** text button with `mdi-restore` icon, only visible when a filter is not on its default.
- Full spec in Section 7.

### 5.3 KPI row
- 4 `MetricCard`s, equal width (`cols="12" sm="6" lg="3"`).
- Order (left to right, most to least important): Total shipments → On-time delivery rate → Avg. transit time → Open exceptions.
- All 4 cards are the same height.

### 5.4 Charts row
- **Shipment volume by month** (`lg="7"`): vertical **stacked bar** chart, one bar per month, stacked by region using the region colors. Y-axis formatted as `10K, 20K…`. Legend below the chart. When a single region is selected, show a single-color bar in that region's color (not stacked).
- **On-time delivery rate** (`lg="5"`): **line chart** by month. Y-axis from **85% to 100%** (not 0–100, or the changes become invisible). Add a **dashed horizontal line at 95%** labeled "Target 95%" in the warning color. Points below the target are drawn in the error color; points at or above in the primary color.
- Chart card height: **360px**.
- Months **outside** the selected period stay visible but are dimmed to 30% opacity, so the year's context isn't lost.

### 5.5 Detail row
- **Regional performance** (`lg="7"`): a `v-table` with columns:
  `Region` · `Shipments` · `On-time %` · `Avg. transit` · `Open exceptions` · `Status`
  - Numbers are right-aligned. Text is left-aligned.
  - `Status` is a small dot + word: **On track** (success, on-time ≥ 95%), **Watch** (warning, 92–94.9%), **At risk** (error, < 92%).
  - Default sort: by on-time %, lowest first (problems on top).
  - When a single region is selected in the filter, that row is highlighted (primary color at 20% opacity background, plus a 3px primary accent bar on its left edge) and the other rows stay visible. This lets the VP compare.
  - Clicking a row sets the Region filter to that region.
- **Open exceptions** (`lg="5"`): a list, not a table.
  - Header: "Open exceptions" + a count badge.
  - Each row: severity chip (High / Medium / Low) · exception type (bold) · region name and customer (secondary text) · "Opened 4 days ago" (caption, right-aligned).
  - Sorted by severity (high first), then oldest first.
  - Show the first **8**, then a "Show all (37)" text button that expands the list in place. The card scrolls internally after expansion so the page layout doesn't jump.
  - Filters by region. Ignores the date filter.
  - Empty state (no exceptions for a region): `mdi-check-circle-outline` icon in success color + "No open exceptions in Southwest."

---

## 6. MetricCard component (reusable)

One component, used 4 times. Everything that changes between cards is a prop.

### Props

| Prop | Type | Required | Example | What it does |
|---|---|---|---|---|
| `label` | string | yes | `"On-time delivery rate"` | Card title |
| `value` | number | yes | `93.4` | The big number (raw number; the card formats it) |
| `format` | `'number' \| 'percent' \| 'days' \| 'count'` | yes | `'percent'` | How `value` is displayed (`612,480` / `93.4%` / `2.8 days` / `37`) |
| `icon` | string | no | `"mdi-clock-check-outline"` | Icon in the top-right corner |
| `caption` | string | no | `"Target 95%"` | Small line under the value |
| `trendDirection` | `'up' \| 'down' \| 'flat'` | no | `'down'` | Which arrow to show. Hide trend row if not given. |
| `trendValue` | string | no | `"0.8 pts"` | The change, already formatted |
| `trendLabel` | string | no | `"vs Q2"` | What it's compared to |
| `higherIsBetter` | boolean | no (default `true`) | `false` | Decides the trend **color**. Up is green only if higher is better. For transit time and exceptions, down is green. |
| `status` | `'default' \| 'warning' \| 'critical'` | no | `'warning'` | Shows a small status badge in the card's top-right, next to the icon (warning color for `'warning'`, error color for `'critical'`). Used on the on-time card with the same thresholds as the Regional table: **Watch** (92–94.9%) and **At risk** (< 92%). |
| `statusLabel` | string | no | `"At risk"` | Text inside the status badge. No badge is shown without it. |
| `loading` | boolean | no | `false` | Shows a skeleton placeholder in place of the value |

### Icons per card
- Total shipments: `mdi-package-variant-closed`
- On-time delivery rate: `mdi-clock-check-outline`
- Avg. transit time: `mdi-truck-delivery-outline`
- Open exceptions: `mdi-alert-circle-outline`

### Card anatomy (top to bottom)
1. Row: `label` (left) + `icon` (right, 20px, secondary text color)
2. 12px gap
3. `value` (display style)
4. 4px gap
5. `caption` (caption style, secondary color)
6. 12px gap
7. Trend row: arrow icon (`mdi-arrow-up` / `mdi-arrow-down` / `mdi-minus`) + `trendValue` in the trend color, then `trendLabel` in secondary color

Padding: **20px**. Min height: **152px**. Trend color is never the *only* signal; the arrow and the +/− sign must always be there.

### Card captions
- Total shipments: "Delivered in period"
- On-time delivery rate: "Target 95%"
- Avg. transit time: "Pickup to delivery"
- Open exceptions: a notification-style badge, "⚠ **X** high severity" (error color on a tinted error background) when X > 0; plain "No high severity" otherwise

---

## 7. Interactions

### 7.1 Period filter (dropdown, `v-select`)
- Options: **Full year 2026** (default), **Q1**, **Q2**, **Q3**, **Q4**, then each month **Jan 2026 … Dec 2026** under a "Months" subheader.
- Width 220px, `variant="outlined"`, `density="comfortable"`, `mdi-calendar-blank-outline` icon at the start.
- Changing it updates: all 4 KPI cards (except Open exceptions value), the trend comparisons, the chart dimming, and the Regional table numbers.

### 7.2 Region filter (chip group, `v-chip-group`)
- Chips: **All regions** (default), Northeast, Southeast, Midwest, Southwest, West.
- Single-select. One chip is always selected (clicking the active chip does nothing).
- Selected chip: filled with primary color. Unselected: outlined, secondary text.
- Changing it updates **everything** on the page, including exceptions.

### 7.3 General behavior
- Filters apply instantly. No "Apply" button.
- Filter choices are saved in the URL (e.g. `?period=q3&region=west`) so a link can be shared and the browser back button works. If the URL has an invalid value, fall back to the default.
- "Reset filters" returns both filters to default.
- **Hover:** chart tooltips show the month, the exact value, and (on the stacked bar) the region. Table rows get a subtle hover background (white at 4% opacity). Cards do **not** have hover effects since they aren't clickable.
- **Keyboard:** every filter and clickable row can be reached with Tab and activated with Enter/Space. Focus rings must be visible.
- No animations longer than 200ms. Charts may animate on first load only.

---

## 8. Style

**Mood:** calm, confident, "control room." Dense with information but never crowded. Color is used to signal status, not to decorate.

### 8.1 Theme
Dark theme (matches the current shell). Set these as a custom Vuetify theme named `fastforwardDark` in the Vuetify plugin file, so colors live in one place and are not hard-coded in components.

| Token | Hex | Use |
|---|---|---|
| `background` | `#0F1217` | Page background |
| `surface` | `#181C23` | Cards, app bar |
| `surface-variant` | `#222731` | Table header, chip outlines, skeletons |
| `border` | `#2A303B` | 1px borders and dividers |
| `on-surface` (text primary) | `#E8EAED` | Values, titles |
| text secondary | `#9AA3B2` | Labels, captions, axis text |
| `primary` | `#7C8CF8` | Brand accent, selected chip, links, focus ring |
| `success` | `#4ADE80` | Good trend, On track |
| `warning` | `#FBBF24` | Target line, Watch, medium severity |
| `error` | `#F87171` | Bad trend, At risk, high severity |
| `info` | `#60A5FA` | Low severity |

**Region colors** (charts and legends only; each is distinguishable on the dark background):
| Region | Hex |
|---|---|
| Northeast | `#7C8CF8` (indigo) |
| Southeast | `#38BDF8` (sky) |
| Midwest | `#FB923C` (orange) |
| Southwest | `#F472B6` (pink) |
| West | `#2DD4BF` (teal) |

All text must meet WCAG AA contrast (4.5:1 for body text, 3:1 for large text) against its background.

### 8.2 Typography
Font: **Inter** (load from Google Fonts, fall back to `system-ui, sans-serif`). Set it as Vuetify's default font. All numbers use `font-variant-numeric: tabular-nums` so digits line up and don't jiggle when filters change.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| Display | 32 / 40px | 600 | KPI values |
| Title | 18 / 24px | 600 | App bar company name |
| Section title | 16 / 24px | 600 | Card headings ("Shipment volume by month") |
| Body | 14 / 20px | 400 | Table cells, list items |
| Label | 14 / 20px | 500 | KPI labels, chip text |
| Caption | 12 / 16px | 400 | Captions, axis labels, timestamps |

Sentence case everywhere ("On-time delivery rate", not "On-Time Delivery Rate"). No all-caps except severity chips, which may use 11px uppercase with 0.5px letter spacing.

### 8.3 Spacing, shape, elevation
- **8px spacing system.** All gaps and padding are multiples of 4, preferably 8 (8, 12, 16, 20, 24, 32).
- Card corner radius: **12px**. Chips and buttons: **8px**. Severity chips: fully rounded.
- Cards: `surface` background + 1px `border`, **no drop shadows** (`elevation="0"`, `variant="flat"`).
- Card inner padding: 20px for MetricCards, 24px for chart and detail cards.
- Charts: gridlines in `border` color at 50% opacity, horizontal only. No chart borders. Bar corner radius 4px (top only). Line width 2px, points 4px.

---

## 9. Out of scope
- Login or password screens (Vercel's built-in password protection may be added at deploy time instead)
- Editing, creating, or resolving exceptions
- Exporting, printing, or downloading
- Real data, APIs, or a database
- Multiple pages
- Light mode

---

## 10. Nice to haves (only after everything above works)
1. **Light mode toggle** in the app bar, with a matching `fastforwardLight` theme.
2. **Responsive tablet/mobile layout:** cards stack 2-up at 600–1279px and 1-up under 600px; region chips become a dropdown under 600px.
3. **Sparklines** inside each MetricCard (tiny 12-month line under the value).
4. **Exception detail drawer:** clicking an exception opens a right-side `v-navigation-drawer` with all its fields.
5. **"Presentation mode"** button that hides the filter bar and enlarges type ~15% for the conference room screen.
6. **Custom date range picker** in place of the period dropdown.
7. **Print-friendly stylesheet** for leadership packets.

---

## 11. Done when (acceptance checklist)
- [ ] Header reads "FastForward Logistics · Operations Overview" with the data-as-of date
- [ ] No leftover revenue / visitors / conversion / orders content anywhere
- [ ] `src/data/metrics.json` exists, matches Section 4.3, and follows the realism rules in 4.4
- [ ] 4 KPI cards all use the single `MetricCard` component
- [ ] Trend colors are correct for "lower is better" metrics (transit time, exceptions)
- [ ] Period and Region filters update every section as described in Section 7
- [ ] On-time chart shows the dashed 95% target line
- [ ] Regional table highlights the selected region and sorts problems to the top
- [ ] Exceptions list has severity chips, sorting, "Show all," and an empty state
- [ ] Colors and fonts come from the theme, not hard-coded in components
- [ ] `npm run build` passes and the Vercel deploy works

---

## 12. How I'll work with Copilot on this (notes to self)
Build in this order and commit after each step:
1. Theme + fonts + app bar + filter bar (filters not wired up yet)
2. `metrics.json` + `types/metrics.ts` → review the numbers before going on
3. `MetricCard` + KPI row wired to the data
4. Charts row
5. Regional table + exceptions list
6. Wire up filters + URL saving
7. Polish pass (spacing, colors, states) using screenshots

---

## Setup notes

### Commands used

```sh
npm create vue@latest my-dashboard -- --typescript --router
# Project files were then moved from my-dashboard/ to the workspace root
npm install
npm install vuetify@^3 @mdi/font chart.js vue-chartjs
npm install -D vite-plugin-vuetify
npm run dev
```

- Pin Vuetify with `vuetify@^3`. Plain `npm install vuetify` now installs Vuetify 4.
- The npm package for "vue-chart.js" is called `vue-chartjs`.
- Register Vuetify in `src/main.ts` (see `src/plugins/vuetify.ts`). Add `vite-plugin-vuetify` to `vite.config.ts` so Vuetify components are imported automatically.
- Chart.js needs its chart types, scales and plugins registered once (see `src/plugins/chart.ts`) before `vue-chartjs` components will render.

### Running more than one Vue site at once (ports)

A **port** is a numbered slot on your computer that a program listens on for connections. `localhost` is the address of your computer, and the port is the number after the colon. In `http://localhost:5173`, the port is `5173`.

**Why each site needs its own port:** only one program can listen on a given port at a time. That way, when your browser connects to `localhost:5173`, it reaches exactly one server. If a second dev server tries to use a port that's already taken, it either fails with `Port 5173 is already in use` or moves to a different port.

**How Vite picks a port:**
- Vite tries **5173** first.
- If 5173 is busy, Vite moves to the next free port (5174, 5175, …) and prints the URL it chose in the terminal. Always check that URL.
- With `--strictPort`, Vite stops with an error instead of switching ports.
- To choose a port yourself, run `npm run dev -- --port 5174`. To make that port permanent, add `server: { port: 5174 }` to `vite.config.ts`.

**How many ports are there?** Ports are numbered 0–65535, so there are 65,536 in total:

| Range | Name | Notes |
| --- | --- | --- |
| 0–1023 | Well-known | Reserved for standard services (80 = HTTP, 443 = HTTPS). Usually need admin rights. |
| 1024–49151 | Registered | Where dev servers live (Vite 5173, many other tools 3000, 8080). Fine for local work. |
| 49152–65535 | Dynamic / ephemeral | The operating system hands these out temporarily, e.g. for your outgoing connections. Best avoided for dev servers. |

In practice you can run as many local sites as your computer has memory for. You will never run out of ports.

**Troubleshooting: "the wrong site opened"**

If `localhost:5173` shows a different project, another dev server is already using that port. You can:
1. Use the URL printed in the terminal for this project (e.g. `localhost:5174`).
2. Stop the other server with `Ctrl+C` in its terminal.
3. Find what's using the port with `lsof -nP -iTCP:5173 -sTCP:LISTEN`. It shows the program's PID, which you can stop with `kill <PID>`.

In this project, the "Links" site (`Protogen 200`) runs on **5173** and **my-dashboard** runs on **5174**.