import React from 'react'
import WorkspacePage from '../../modules/workspace/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'

function Workspace({ profile, isAuthenticated, setLoginVisible }) {
  return (
    <>
      <Seo title="Workspace" noindex />
      <WorkspacePage {...{ profile, isAuthenticated, setLoginVisible }} />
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

export default Workspace
