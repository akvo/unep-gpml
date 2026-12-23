import React from 'react'
import EventPage from '../../modules/event-page/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'

function Events({ setLoginVisible, isAuthenticated }) {
  return (
    <>
      <Seo
        title="Events"
        description="Upcoming and past events on plastic pollution and marine litter from the Global Plastics Hub community."
      />
      <EventPage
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

export default Events
