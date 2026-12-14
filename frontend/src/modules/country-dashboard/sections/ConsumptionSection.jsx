import React from 'react'
import { Row, Col } from 'antd'
import dynamic from 'next/dynamic'
import SectionText from './SectionText'
import ChartCard from '../ChartCard'
import SectionBlocks from '../SectionBlocks'
import styles from '../CountryOverview.module.scss'

const PlasticConsumptionChart = dynamic(
  () => import('../charts/PlasticConsumptionChart'),
  { ssr: false }
)

const ConsumptionSection = React.forwardRef(
  (
    {
      textContent,
      countryData,
      countryName,
      countryCode,
      layers,
      layerLoading,
    },
    ref
  ) => {
    if (textContent?.consumption?.blocks) {
      return (
        <div
          ref={ref}
          data-section="consumption"
          className={styles.dashboardSection}
        >
          <h2 className={styles.sectionTitle}>Consumption</h2>
          <SectionBlocks
            blocks={textContent.consumption.blocks}
            context={{
              countryName,
              countryData,
              layers,
              layerLoading,
              production: textContent.production,
            }}
          />
        </div>
      )
    }

    if (!textContent?.consumption) return null

    return (
      <div
        ref={ref}
        data-section="consumption"
        className={styles.dashboardSection}
      >
        <h2 className={styles.sectionTitle}>Consumption</h2>

        {textContent.consumption.content && (
          <div className="consumption-section">
            <SectionText
              template={textContent.consumption.content}
              placeholders={{ country: countryName }}
            />
          </div>
        )}

        {countryData && countryCode !== 'JPN' && (
          <Row className={styles.chartRow}>
            <Col span={24}>
              <ChartCard>
                <PlasticConsumptionChart countryData={countryData} />
              </ChartCard>
            </Col>
          </Row>
        )}
      </div>
    )
  }
)

ConsumptionSection.displayName = 'ConsumptionSection'
export default ConsumptionSection
