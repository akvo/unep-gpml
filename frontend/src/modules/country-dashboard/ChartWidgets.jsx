import React from 'react'
import { Row, Col } from 'antd'
import dynamic from 'next/dynamic'
import ChartCard from './ChartCard'
import styles from './CountryOverview.module.scss'

/**
 * Chart placeholders that editors can put in Country Dashboard Strapi texts,
 * e.g. a paragraph containing only "[ImportExportCharts]". The chart renders
 * at that position and is left out of its default position in the section.
 */

const ProductionPieChart = dynamic(
  () => import('./charts/ProductionPieChart'),
  {
    ssr: false,
  }
)
const PlasticImportExportChart = dynamic(
  () => import('./charts/PlasticImportExportChart'),
  { ssr: false }
)
const PlasticImportExportTonnesChart = dynamic(
  () => import('./charts/PlasticImportExportTonnesChart'),
  { ssr: false }
)
const PlasticImportExportPieCharts = dynamic(
  () => import('./charts/PlasticImportExportPieChart'),
  { ssr: false }
)
const TradingPartnersBarChart = dynamic(
  () => import('./charts/TradingPartnersBarChart'),
  { ssr: false }
)
const TradeCompositionPieChart = dynamic(
  () => import('./charts/TradeCompositionPieChart'),
  { ssr: false }
)
const TopProductsTable = dynamic(() => import('./charts/TopProductsTable'), {
  ssr: false,
})
const PlasticConsumptionChart = dynamic(
  () => import('./charts/PlasticConsumptionChart'),
  { ssr: false }
)
const MSWGenerationChart = dynamic(() => import('./charts/MSWGeneration'), {
  ssr: false,
})
const PlasticCompositionChart = dynamic(
  () => import('./charts/PlasticCompositionChart'),
  { ssr: false }
)

const card = (chart) => (
  <Row className={styles.chartRow}>
    <Col span={24}>
      <ChartCard>{chart}</ChartCard>
    </Col>
  </Row>
)

const pair = (left, right) => (
  <Row gutter={[16, 16]} className={styles.chartRow}>
    <Col xs={24} md={12}>
      <ChartCard>{left}</ChartCard>
    </Col>
    <Col xs={24} md={12}>
      <ChartCard>{right}</ChartCard>
    </Col>
  </Row>
)

const table = (type, p) => (
  <div className={`${styles.chartRow} ${styles.fullWidthMobile}`}>
    <TopProductsTable
      countryData={p.countryData}
      type={type}
      countryName={p.countryName}
    />
  </div>
)

// Each widget renders from the props its section passes to SectionText
const WIDGETS = {
  ProductionChart: (p) =>
    p.production?.chartData &&
    card(
      <ProductionPieChart
        chartData={p.production.chartData}
        chartTitle={p.production.chartTitle}
        chartSource={p.production.chartSource}
        chartSourceUrl={p.production.chartSourceUrl}
      />
    ),
  ImportExportValueChart: (p) =>
    card(
      <PlasticImportExportChart layers={p.layers} loading={p.layerLoading} />
    ),
  ImportExportTonnesChart: (p) =>
    card(
      <PlasticImportExportTonnesChart
        layers={p.layers}
        loading={p.layerLoading}
      />
    ),
  ImportExportPieCharts: (p) =>
    pair(
      <PlasticImportExportPieCharts
        chartType="import"
        layers={p.layers}
        loading={p.layerLoading}
      />,
      <PlasticImportExportPieCharts
        chartType="export"
        layers={p.layers}
        loading={p.layerLoading}
      />
    ),
  TradingPartnersChart: (p) =>
    p.countryData &&
    card(<TradingPartnersBarChart countryData={p.countryData} />),
  TradeCompositionCharts: (p) =>
    p.countryData &&
    pair(
      <TradeCompositionPieChart countryData={p.countryData} type="import" />,
      <TradeCompositionPieChart countryData={p.countryData} type="export" />
    ),
  TopImportsTable: (p) => p.countryData && table('import', p),
  TopExportsTable: (p) => p.countryData && table('export', p),
  ConsumptionChart: (p) =>
    p.countryData &&
    card(<PlasticConsumptionChart countryData={p.countryData} />),
  WasteCharts: (p) =>
    pair(
      <MSWGenerationChart
        layers={p.layers}
        layerLoading={p.layerLoading}
        countriesWithRegions={p.countriesWithRegions}
        regionLoading={p.regionLoading}
      />,
      <PlasticCompositionChart
        layers={p.layers}
        layerLoading={p.layerLoading}
        countriesWithRegions={p.countriesWithRegions}
        regionLoading={p.regionLoading}
      />
    ),
}

// Placeholders that stand for several widgets, in display order
const WIDGET_GROUPS = {
  ImportExportCharts: [
    'ImportExportValueChart',
    'ImportExportTonnesChart',
    'ImportExportPieCharts',
  ],
}

const ALL_NAMES = [...Object.keys(WIDGETS), ...Object.keys(WIDGET_GROUPS)]
const PLACEHOLDER_RE = new RegExp(`\\[(${ALL_NAMES.join('|')})\\]`, 'g')
const PARAGRAPH_RE = new RegExp(
  `<p[^>]*>\\s*\\[(${ALL_NAMES.join('|')})\\]\\s*</p>`,
  'g'
)

export const WIDGET_TAG = 'cd-widget'

// Turns placeholders into <cd-widget> tags; a placeholder alone in a paragraph
// replaces the paragraph so the chart is not nested inside a <p>
export const markWidgets = (html) =>
  html
    .replace(PARAGRAPH_RE, `<${WIDGET_TAG} name="$1"></${WIDGET_TAG}>`)
    .replace(PLACEHOLDER_RE, `<${WIDGET_TAG} name="$1"></${WIDGET_TAG}>`)

export const renderWidget = (name, props) => {
  const names = WIDGET_GROUPS[name] || [name]
  return (
    <React.Fragment key={name}>
      {names.map((n) => (
        <React.Fragment key={n}>{WIDGETS[n]?.(props) || null}</React.Fragment>
      ))}
    </React.Fragment>
  )
}

// Names of all widgets placed anywhere in a text section (groups expanded),
// so the section can skip their default positions
export const placedWidgets = (section) => {
  const placed = new Set()
  const collect = (value) => {
    if (typeof value === 'string') {
      for (const [, name] of value.matchAll(PLACEHOLDER_RE)) {
        ;(WIDGET_GROUPS[name] || [name]).forEach((n) => placed.add(n))
      }
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(collect)
    }
  }
  collect(section)
  return placed
}
