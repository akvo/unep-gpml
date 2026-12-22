import axios from 'axios'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { getCountryDashboardStrapiUrl } from '../utils/misc'

// Country Dashboard sections whose text is built from a template filled with
// values calculated per country, and the Strapi API holding the template
const GENERIC_SECTIONS = {
  trade: 'cd-trades',
  waste: 'cd-waste-managements',
  environment: 'cd-environments',
}

const POPULATE = 'populate[blocks][on][cd-blocks.text][populate]=*'

// The GENERIC entry of a CD_* type: its text block is the template,
// placeholdersTemplate the values to calculate and title the section title
const fetchTemplate = async (strapiUrl, api, locale) => {
  const res = await axios.get(
    `${strapiUrl}/api/${api}?filters[countryCode][$eq]=GENERIC&locale=${locale}&${POPULATE}`
  )
  const attributes = res.data?.data?.[0]?.attributes
  if (!attributes) return undefined
  const textBlock = (attributes.blocks || []).find(
    (block) => block.__component === 'cd-blocks.text'
  )
  return {
    title: attributes.title,
    template: textBlock?.content || '',
    placeholders: attributes.placeholdersTemplate || [],
  }
}

/**
 * Templates of the generic Country Dashboard texts (formerly in Category →
 * textTemplate), in the page language: { trade, waste, environment }, each
 * { title, template, placeholders } or undefined when missing in Strapi.
 */
const useGenericTemplates = () => {
  const router = useRouter()
  const locale = router.locale || 'en'
  const [templates, setTemplates] = useState({})

  useEffect(() => {
    let cancelled = false
    const strapiUrl = getCountryDashboardStrapiUrl()
    const keys = Object.keys(GENERIC_SECTIONS)

    Promise.all(
      keys.map((key) =>
        fetchTemplate(strapiUrl, GENERIC_SECTIONS[key], locale).catch(
          (error) => {
            console.error(`Error fetching the ${key} template:`, error)
            return undefined
          }
        )
      )
    ).then((results) => {
      if (cancelled) return
      setTemplates(
        keys.reduce((acc, key, i) => ({ ...acc, [key]: results[i] }), {})
      )
    })

    return () => {
      cancelled = true
    }
  }, [locale])

  return templates
}

export default useGenericTemplates
