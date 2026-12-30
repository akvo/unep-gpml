import React from 'react'
import HelpCenterPage from '../../modules/help-center/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'

function HelpCenter() {
  return (
    <>
      <Seo
        title="Help Centre"
        description="Answers to common questions about using the Global Plastics Hub: finding resources, joining the community and sharing your work."
      />
      <HelpCenterPage />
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

export default HelpCenter
