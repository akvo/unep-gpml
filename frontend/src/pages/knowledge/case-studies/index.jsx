import React from 'react'
import CaseStudiesPage from '../../../modules/case-studies/view'
import { loadCatalog } from '../../../translations/utils'
import Seo from '../../../components/seo'

function CaseStudies() {
  return (
    <>
      <Seo
        title="Case Studies"
        description="Case studies of action against plastic pollution and marine litter from around the world."
      />
      <CaseStudiesPage />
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

export default CaseStudies
