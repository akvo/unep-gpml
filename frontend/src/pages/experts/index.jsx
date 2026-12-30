import React from 'react'
import ExpertsPage from '../../modules/experts/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'

function Experts({ setLoginVisible, isAuthenticated }) {
  return (
    <>
      <Seo
        title="Experts"
        description="Find experts on plastic pollution and marine litter in the Global Plastics Hub community."
      />
      <ExpertsPage
        setLoginVisible={setLoginVisible}
        isAuthenticated={isAuthenticated}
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

export default Experts
