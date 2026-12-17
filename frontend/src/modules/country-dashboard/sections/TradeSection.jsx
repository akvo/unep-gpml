import React from 'react'
import { Row, Col } from 'antd'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import SectionText from './SectionText'
import KeyTrends from './KeyTrends'
import ChartCard from '../ChartCard'
import SectionBlocks from '../SectionBlocks'
import styles from '../CountryOverview.module.scss'

const PlasticImportExportChart = dynamic(
  () => import('../charts/PlasticImportExportChart'),
  { ssr: false }
)
const PlasticImportExportTonnesChart = dynamic(
  () => import('../charts/PlasticImportExportTonnesChart'),
  { ssr: false }
)
const PlasticImportExportPieCharts = dynamic(
  () => import('../charts/PlasticImportExportPieChart'),
  { ssr: false }
)
const TradingPartnersBarChart = dynamic(
  () => import('../charts/TradingPartnersBarChart'),
  { ssr: false }
)
const TradeCompositionPieChart = dynamic(
  () => import('../charts/TradeCompositionPieChart'),
  { ssr: false }
)
const TopProductsTable = dynamic(() => import('../charts/TopProductsTable'), {
  ssr: false,
})

const TradeSection = React.forwardRef(
  (
    {
      textContent,
      countryData,
      countryName,
      layers,
      layerLoading,
      strapiTradeContent,
      tradeCategoryName,
      headerExtra,
    },
    ref
  ) => {
    const router = useRouter()

    if (textContent?.trade?.blocks) {
      return (
        <div ref={ref} data-section="trade" className={styles.dashboardSection}>
          <div className={styles.sectionTitleRow}>
            <h2 className={styles.sectionTitle}>
              {tradeCategoryName || 'Trade'}
            </h2>
            {headerExtra}
          </div>
          <SectionBlocks
            blocks={textContent.trade.blocks}
            context={{
              countryName,
              countryData,
              layers,
              layerLoading,
              strapiTradeContent,
            }}
          />
        </div>
      )
    }

    if (!textContent?.trade && !strapiTradeContent) return null

    return (
      <div ref={ref} data-section="trade" className={styles.dashboardSection}>
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>
            {tradeCategoryName || 'Trade'}
          </h2>
          {headerExtra}
        </div>

        {textContent?.trade?.keyTrends && (
          <KeyTrends
            items={textContent.trade.keyTrends}
            title="Key Trade Trends"
            placeholders={{ country: countryName }}
          />
        )}

        {strapiTradeContent ? (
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
            {strapiTradeContent.trends && !textContent?.trade?.summary && (
              <Row style={{ marginTop: 16, marginBottom: 24 }}>
                <Col span={24}>
                  <div className={styles.textColumn}>
                    {strapiTradeContent.trends}
                  </div>
                </Col>
              </Row>
            )}
            {textContent?.trade?.summary && (
              <Col xs={24} md={24}>
                <SectionText
                  template={textContent.trade.summary}
                  placeholders={{ country: countryName }}
                />
              </Col>
            )}
          </>
        ) : (
          <Row gutter={[24, 16]}>
            {textContent?.trade?.summaryLeft && (
              <Col xs={24} md={12}>
                <SectionText
                  template={textContent.trade.summaryLeft}
                  placeholders={{ country: countryName }}
                />
              </Col>
            )}
            {textContent?.trade?.summary && (
              <Col xs={24} md={textContent.trade.summaryLeft ? 12 : 24}>
                <SectionText
                  template={textContent.trade.summary}
                  placeholders={{ country: countryName }}
                />
              </Col>
            )}
          </Row>
        )}

        {/* Strapi layer-based charts (flagged in STRAPI_LAYER_CHARTS) */}
        <Row className={styles.chartRow}>
          <Col span={24}>
            <ChartCard>
              <PlasticImportExportChart
                layers={layers}
                loading={layerLoading}
              />
            </ChartCard>
          </Col>
        </Row>

        <Row className={styles.chartRow}>
          <Col span={24}>
            <ChartCard>
              <PlasticImportExportTonnesChart
                layers={layers}
                loading={layerLoading}
              />
            </ChartCard>
          </Col>
        </Row>

        <Row gutter={[16, 16]} className={styles.chartRow}>
          <Col xs={24} md={12}>
            <ChartCard>
              <PlasticImportExportPieCharts
                chartType="import"
                layers={layers}
                loading={layerLoading}
              />
            </ChartCard>
          </Col>
          <Col xs={24} md={12}>
            <ChartCard>
              <PlasticImportExportPieCharts
                chartType="export"
                layers={layers}
                loading={layerLoading}
              />
            </ChartCard>
          </Col>
        </Row>

        {countryData && (
          <>
            <h3 className={styles.sectionHeading}>Top Trading Partners</h3>
            <Row gutter={[24, 16]} className={styles.chartRow}>
              {textContent?.trade?.tradingPartners && (
                <Col xs={24} md={9}>
                  <SectionText
                    template={textContent.trade.tradingPartners}
                    placeholders={{ country: countryName }}
                  />
                </Col>
              )}
              <Col xs={24} md={textContent?.trade?.tradingPartners ? 15 : 24}>
                <ChartCard>
                  <TradingPartnersBarChart countryData={countryData} />
                </ChartCard>
              </Col>
            </Row>

            {textContent?.trade?.productCategories && (
              <>
                <h3 className={styles.sectionHeading}>
                  Top Product Categories
                </h3>
                <div style={{ marginBottom: 30 }}>
                  <SectionText
                    template={textContent.trade.productCategories}
                    placeholders={{ country: countryName }}
                  />
                </div>
              </>
            )}

            <Row gutter={[16, 16]} className={styles.chartRow}>
              <Col xs={24} md={12}>
                <ChartCard>
                  <TradeCompositionPieChart
                    countryData={countryData}
                    type="import"
                  />
                </ChartCard>
              </Col>
              <Col xs={24} md={12}>
                <ChartCard>
                  <TradeCompositionPieChart
                    countryData={countryData}
                    type="export"
                  />
                </ChartCard>
              </Col>
            </Row>

            <div className={`${styles.chartRow} ${styles.fullWidthMobile}`}>
              <TopProductsTable
                countryData={countryData}
                type="import"
                countryName={countryName}
              />
            </div>

            <div className={`${styles.chartRow} ${styles.fullWidthMobile}`}>
              <TopProductsTable
                countryData={countryData}
                type="export"
                countryName={countryName}
              />
            </div>
          </>
        )}
      </div>
    )
  }
)

TradeSection.displayName = 'TradeSection'
export default TradeSection
