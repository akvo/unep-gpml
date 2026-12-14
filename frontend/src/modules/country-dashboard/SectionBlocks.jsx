import React from 'react'
import { Row, Col } from 'antd'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import ChartCard from './ChartCard'
import SectionText from './sections/SectionText'
import KeyTrends from './sections/KeyTrends'
import LifeCycleInsights from './sections/LifeCycleInsights'
import useRegions from '../../hooks/useRegions'
import styles from './CountryOverview.module.scss'

/**
 * Renders the Strapi blocks (cd-blocks.* components) of a Country Dashboard
 * section. Each block reproduces the markup the sections used before the
 * content moved to Strapi, so migrated pages look the same.
 */

const ProductionPieChart = dynamic(
  () => import('./charts/ProductionPieChart'),
  { ssr: false }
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

const WasteChart = ({ Chart, layers, layerLoading }) => {
  const { countriesWithRegions, loading: regionLoading } = useRegions()
  return (
    <Chart
      layers={layers}
      layerLoading={layerLoading}
      countriesWithRegions={countriesWithRegions}
      regionLoading={regionLoading}
    />
  )
}

// Chart block options (cd-blocks.chart `chart` enumeration). `single` charts
// render in one card, `pair` charts side by side, `table` without a card.
const CHARTS = {
  ProductionChart: {
    layout: 'single',
    render: ({ production }) =>
      production?.chartData && (
        <ProductionPieChart
          chartData={production.chartData}
          chartTitle={production.chartTitle}
          chartSource={production.chartSource}
          chartSourceUrl={production.chartSourceUrl}
        />
      ),
  },
  ImportExportValueChart: {
    layout: 'single',
    render: ({ layers, layerLoading }) => (
      <PlasticImportExportChart layers={layers} loading={layerLoading} />
    ),
  },
  ImportExportTonnesChart: {
    layout: 'single',
    render: ({ layers, layerLoading }) => (
      <PlasticImportExportTonnesChart layers={layers} loading={layerLoading} />
    ),
  },
  ImportExportPieCharts: {
    layout: 'pair',
    render: ({ layers, layerLoading }) => [
      <PlasticImportExportPieCharts
        chartType="import"
        layers={layers}
        loading={layerLoading}
      />,
      <PlasticImportExportPieCharts
        chartType="export"
        layers={layers}
        loading={layerLoading}
      />,
    ],
  },
  TradingPartnersChart: {
    layout: 'single',
    render: ({ countryData }) =>
      countryData && <TradingPartnersBarChart countryData={countryData} />,
  },
  TradeCompositionCharts: {
    layout: 'pair',
    render: ({ countryData }) =>
      countryData && [
        <TradeCompositionPieChart countryData={countryData} type="import" />,
        <TradeCompositionPieChart countryData={countryData} type="export" />,
      ],
  },
  TopImportsTable: {
    layout: 'table',
    render: ({ countryData, countryName }) =>
      countryData && (
        <TopProductsTable
          countryData={countryData}
          type="import"
          countryName={countryName}
        />
      ),
  },
  TopExportsTable: {
    layout: 'table',
    render: ({ countryData, countryName }) =>
      countryData && (
        <TopProductsTable
          countryData={countryData}
          type="export"
          countryName={countryName}
        />
      ),
  },
  ConsumptionChart: {
    layout: 'single',
    render: ({ countryData }) =>
      countryData && <PlasticConsumptionChart countryData={countryData} />,
  },
  WasteCharts: {
    layout: 'pair',
    render: ({ layers, layerLoading }) => [
      <WasteChart
        Chart={MSWGenerationChart}
        layers={layers}
        layerLoading={layerLoading}
      />,
      <WasteChart
        Chart={PlasticCompositionChart}
        layers={layers}
        layerLoading={layerLoading}
      />,
    ],
  },
}

const ChartBlock = ({ chart, context }) => {
  const def = CHARTS[chart]
  const rendered = def?.render(context)
  if (!rendered) return null

  if (def.layout === 'pair') {
    const [left, right] = rendered
    return (
      <Row gutter={[16, 16]} className={styles.chartRow}>
        <Col xs={24} md={12}>
          <ChartCard>{left}</ChartCard>
        </Col>
        <Col xs={24} md={12}>
          <ChartCard>{right}</ChartCard>
        </Col>
      </Row>
    )
  }
  if (def.layout === 'table') {
    return (
      <div className={`${styles.chartRow} ${styles.fullWidthMobile}`}>
        {rendered}
      </div>
    )
  }
  return (
    <Row className={styles.chartRow}>
      <Col span={24}>
        <ChartCard>{rendered}</ChartCard>
      </Col>
    </Row>
  )
}

const TextWithChartBlock = ({ content, chart, layout, context }) => {
  const def = CHARTS[chart]
  const rendered = def?.layout === 'single' ? def.render(context) : null
  const placeholders = { country: context.countryName }

  if (layout === 'narrowTextWideChart') {
    return (
      <Row gutter={[24, 16]} className={styles.chartRow}>
        {content && (
          <Col xs={24} md={9}>
            <SectionText template={content} placeholders={placeholders} />
          </Col>
        )}
        {rendered && (
          <Col xs={24} md={content ? 15 : 24}>
            <ChartCard>{rendered}</ChartCard>
          </Col>
        )}
      </Row>
    )
  }
  return (
    <div className={rendered ? 'two-cols-fixed' : undefined}>
      {content && (
        <SectionText template={content} placeholders={placeholders} />
      )}
      {rendered && <ChartCard>{rendered}</ChartCard>}
    </div>
  )
}

const TwoColumnsBlock = ({ left, right, layout, countryName }) => {
  const placeholders = { country: countryName }
  if (!left) return null

  if (layout === 'twoCols') {
    return (
      <div className="two-cols">
        <div className={styles.textColumn}>
          <SectionText template={left} placeholders={placeholders} plain />
        </div>
        {right && (
          <div className={styles.textColumn}>
            <SectionText template={right} placeholders={placeholders} plain />
          </div>
        )}
      </div>
    )
  }
  return (
    <div className={styles.twoColumnText}>
      <SectionText template={left} placeholders={placeholders} />
      {right && <SectionText template={right} placeholders={placeholders} />}
    </div>
  )
}

// Text from the Plastic Trade category template, with values calculated per
// country (built in CountryOverview as strapiTradeContent)
const GenericTradeTextBlock = ({ showTrends, strapiTradeContent }) => {
  const router = useRouter()
  if (!strapiTradeContent) return null

  return (
    <>
      <Row gutter={[24, 16]}>
        <Col xs={24} md={12}>
          <div className={styles.textColumn}>
            {strapiTradeContent.firstHalf}
          </div>
        </Col>
        {router.query.countryCode !== 'SLB' && (
          <Col xs={24} md={12}>
            <div className={styles.textColumn}>
              {strapiTradeContent.secondHalf}
            </div>
          </Col>
        )}
      </Row>
      {showTrends && strapiTradeContent.trends && (
        <Row style={{ marginTop: 16, marginBottom: 24 }}>
          <Col span={24}>
            <div className={styles.textColumn}>{strapiTradeContent.trends}</div>
          </Col>
        </Row>
      )}
    </>
  )
}

const renderBlock = (block, context) => {
  const placeholders = { country: context.countryName }
  switch (block.__component) {
    case 'cd-blocks.text':
      return (
        <div
          style={
            block.spacingBelow === 'large' ? { marginBottom: 30 } : undefined
          }
        >
          <SectionText template={block.content} placeholders={placeholders} />
        </div>
      )
    case 'cd-blocks.heading':
      return <h3 className={styles.sectionHeading}>{block.text}</h3>
    case 'cd-blocks.key-trends':
      return (
        <KeyTrends
          items={block.items}
          title={block.title}
          placeholders={placeholders}
        />
      )
    case 'cd-blocks.chart':
      return <ChartBlock chart={block.chart} context={context} />
    case 'cd-blocks.text-with-chart':
      return <TextWithChartBlock {...block} context={context} />
    case 'cd-blocks.two-columns':
      return <TwoColumnsBlock {...block} countryName={context.countryName} />
    case 'cd-blocks.insight-cards':
      return (
        <LifeCycleInsights
          data={{ sections: block.items }}
          countryName={context.countryName}
        />
      )
    case 'cd-blocks.generic-trade-text':
      return (
        <GenericTradeTextBlock
          showTrends={block.showTrends}
          strapiTradeContent={context.strapiTradeContent}
        />
      )
    default:
      return null
  }
}

/**
 * `context` carries what the blocks need from the section: countryName,
 * countryData, layers, layerLoading, production (chart data from the JSON
 * file) and, for Trade, strapiTradeContent.
 */
const SectionBlocks = ({ blocks, context }) => (
  <>
    {(blocks || []).map((block, i) => (
      <React.Fragment key={`${block.__component}-${block.id ?? i}`}>
        {renderBlock(block, context)}
      </React.Fragment>
    ))}
  </>
)

export default SectionBlocks
