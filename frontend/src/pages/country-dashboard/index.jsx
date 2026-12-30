import React from 'react'
import CountryLib from '../../modules/country-dashboard/view'
import Head from 'next/head'
import Seo from '../../components/seo'
import { loadCatalog } from '../../translations/utils'

function CountryView({ isAuthenticated }) {
  return (
    <>
      <Head>
        <style>{`
          body {
              @media (max-width: 768px) {
              overflow-x: hidden;
            }
          }
        `}</style>
      </Head>
      {/* No canonical URL: the country is chosen in the query string */}
      <Seo
        title="Country Dashboard"
        description="Country profiles of plastic production, trade, consumption, waste management and environmental impact, with the policies behind them."
        canonical={false}
      />
      <CountryLib isAuthenticated={isAuthenticated} />
    </>
  )
}

export const getStaticProps = async (ctx) => {
  return {
    props: {
      i18n: await loadCatalog(ctx.locale),
    },
  }
}

export default React.memo(CountryView)
