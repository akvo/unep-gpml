import React from 'react'
import StakeholderOverview from '../../modules/stakeholder-overview/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'

function Community({ setLoginVisible, isAuthenticated, loadingProfile }) {
  return (
    <>
      <Seo
        title="Members"
        description="Individuals and organisations of the Global Partnership on Plastic Pollution and Marine Litter community."
      />
      <StakeholderOverview
        {...{ loadingProfile, setLoginVisible, isAuthenticated }}
      />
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

export default Community
