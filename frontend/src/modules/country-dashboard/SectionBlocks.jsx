import React from 'react'
import { Row, Col } from 'antd'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import Handlebars from 'handlebars'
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
const CustomChart = dynamic(() => import('./charts/CustomChart'), {
  ssr: false,
})
const ProductsTable = dynamic(() => import('./charts/ProductsTable'), {
  ssr: false,
})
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

// Preset charts (cd-blocks.chart `chart` enumeration), fed by the map layers.
// `single` charts render in one card, `pair` charts side by side.
const CHARTS = {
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
  return (
    <Row className={styles.chartRow}>
      <Col span={24}>
        <ChartCard>{rendered}</ChartCard>
      </Col>
    </Row>
  )
}

const TextWithChartBlock = ({
  content,
  customChart,
  chart,
  layout,
  context,
}) => {
  const def = CHARTS[chart]
  const rendered = customChart ? (
    <CustomChart chart={customChart} countryName={context.countryName} />
  ) : def?.layout === 'single' ? (
    def.render(context)
  ) : null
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

const CustomChartBlock = ({ chart, countryName }) => (
  <Row className={styles.chartRow}>
    <Col span={24}>
      <ChartCard>
        <CustomChart chart={chart} countryName={countryName} />
      </ChartCard>
    </Col>
  </Row>
)

// Consecutive half-width custom charts share a row, two per row
const HalfChartsRow = ({ blocks, countryName }) => (
  <Row gutter={[16, 16]} className={styles.chartRow}>
    {blocks.map((block, i) => (
      <Col xs={24} md={12} key={block.id ?? i}>
        <ChartCard>
          <CustomChart chart={block.chart} countryName={countryName} />
        </ChartCard>
      </Col>
    ))}
  </Row>
)

const isHalfChart = (block) =>
  block.__component === 'cd-blocks.custom-chart' && block.width === 'half'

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

// Products table edited in Strapi: category rows head the product rows below them
const ProductsTableBlock = ({
  title,
  rows,
  sourceLabel,
  sourceUrl,
  countryName,
}) => {
  const dataSource = (rows || []).map((row, i) =>
    row.rowType === 'category'
      ? { key: `group-${i}`, _isGroup: true, _groupLabel: row.description }
      : {
          key: i,
          IMPORTS: row.hsCode,
          __EMPTY: row.description,
          __EMPTY_1: row.value,
        }
  )
  const compiledTitle = Handlebars.compile(title || '', { noEscape: true })({
    country: countryName || 'the country',
  })

  return (
    <div className={`${styles.chartRow} ${styles.fullWidthMobile}`}>
      <ProductsTable
        dataSource={dataSource}
        title={compiledTitle}
        sourceLabel={sourceLabel || undefined}
        sourceUrl={sourceUrl || undefined}
      />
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
    case 'cd-blocks.custom-chart':
      return (
        <CustomChartBlock
          chart={block.chart}
          countryName={context.countryName}
        />
      )
    case 'cd-blocks.text-with-chart':
      return <TextWithChartBlock {...block} context={context} />
    case 'cd-blocks.two-columns':
      return <TwoColumnsBlock {...block} countryName={context.countryName} />
    case 'cd-blocks.products-table':
      return <ProductsTableBlock {...block} countryName={context.countryName} />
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

// Pairs up consecutive half-width charts; every other block stands alone
const groupBlocks = (blocks) =>
  (blocks || []).reduce((groups, block) => {
    const last = groups[groups.length - 1]
    if (isHalfChart(block) && last?.half && last.blocks.length < 2) {
      last.blocks.push(block)
    } else {
      groups.push({ half: isHalfChart(block), blocks: [block] })
    }
    return groups
  }, [])

/**
 * `context` carries what the blocks need from the section: countryName,
 * countryData, layers, layerLoading and, for Trade, strapiTradeContent.
 */
const SectionBlocks = ({ blocks, context }) => (
  <>
    {groupBlocks(blocks).map((group, i) => {
      const first = group.blocks[0]
      return (
        <React.Fragment key={`${first.__component}-${first.id ?? i}`}>
          {group.half ? (
            <HalfChartsRow
              blocks={group.blocks}
              countryName={context.countryName}
            />
          ) : (
            renderBlock(first, context)
          )}
        </React.Fragment>
      )
    })}
  </>
)

export default SectionBlocks
