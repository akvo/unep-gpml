import React from 'react'
import dynamic from 'next/dynamic'
import SectionText from './SectionText'
import ChartCard from '../ChartCard'
import SectionBlocks from '../SectionBlocks'
import styles from '../CountryOverview.module.scss'

const ProductionPieChart = dynamic(
  () => import('../charts/ProductionPieChart'),
  { ssr: false }
)

const ProductionSection = React.forwardRef(
  (
    {
      textContent,
      countryData,
      countryName,
      layers,
      layerLoading,
      headerExtra,
    },
    ref
  ) => {
    if (textContent?.production?.blocks) {
      return (
        <div
          ref={ref}
          data-section="production"
          className={styles.dashboardSection}
        >
          <div className={styles.sectionTitleRow}>
            <h2 className={styles.sectionTitle}>Production</h2>
            {headerExtra}
          </div>
          <SectionBlocks
            blocks={textContent.production.blocks}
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

    if (!textContent?.production) return null

    const {
      chartData,
      chartTitle,
      chartSource,
      chartSourceUrl,
    } = textContent.production

    return (
      <div
        ref={ref}
        data-section="production"
        className={styles.dashboardSection}
      >
        <div className={styles.sectionTitleRow}>
          <h2 className={styles.sectionTitle}>Production</h2>
          {headerExtra}
        </div>
        <div className={chartData && 'two-cols-fixed'}>
          {textContent.production.content && (
            <SectionText
              template={textContent.production.content}
              placeholders={{ country: countryName }}
            />
          )}
          {chartData && (
            <ChartCard>
              <ProductionPieChart
                chartData={chartData}
                chartTitle={chartTitle}
                chartSource={chartSource}
                chartSourceUrl={chartSourceUrl}
              />
            </ChartCard>
          )}
        </div>
      </div>
    )
  }
)

ProductionSection.displayName = 'ProductionSection'
export default ProductionSection
