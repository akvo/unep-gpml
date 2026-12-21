import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import { getCountryDashboardStrapiUrl } from '../utils/misc'

// Strapi content type per text section of the country JSON files
const CD_SECTIONS = {
  production: 'cd-productions',
  trade: 'cd-trades',
  consumption: 'cd-consumptions',
  wasteManagement: 'cd-waste-managements',
  environment: 'cd-environments',
  lifeCycleInsights: 'cd-lifecycles',
}

// A dynamic zone only returns the components listed here, so every block type
// must be named; the nested lists need their own populate
const BLOCKS_POPULATE = [
  'populate[blocks][on][cd-blocks.key-trends][populate]=items',
  'populate[blocks][on][cd-blocks.products-table][populate]=rows',
  'populate[blocks][on][cd-blocks.insight-cards][populate][items][populate]=policyOpportunities',
  'populate[blocks][on][cd-blocks.custom-chart][populate][chart][populate]=rows',
  'populate[blocks][on][cd-blocks.text-with-chart][populate][customChart][populate]=rows',
  ...['text', 'heading', 'chart', 'two-columns', 'generic-trade-text'].map(
    (name) => `populate[blocks][on][cd-blocks.${name}][populate]=*`
  ),
].join('&')

// Fields kept from the JSON file: chart data is not editable in Strapi
const JSON_ONLY_FIELDS = [
  'chartData',
  'chartTitle',
  'chartSource',
  'chartSourceUrl',
]

const STRAPI_META_FIELDS = [
  'countryCode',
  'createdAt',
  'updatedAt',
  'publishedAt',
  'locale',
  'localizations',
]

const isEmpty = (value) =>
  value === null ||
  value === undefined ||
  value === '' ||
  (Array.isArray(value) && value.length === 0)

const dropEmpty = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => !isEmpty(v)))

const listTexts = (items) => (items || []).map((item) => item.text)

// Flattens the nested lists of a block into what KeyTrends and
// LifeCycleInsights take
const toBlock = (block) => {
  if (block.__component === 'cd-blocks.key-trends') {
    return { ...block, items: listTexts(block.items) }
  }
  if (block.__component === 'cd-blocks.insight-cards') {
    return {
      ...block,
      items: (block.items || []).map(({ heading, text, policyOpportunities }) =>
        dropEmpty({
          heading,
          text,
          policyOpportunities: listTexts(policyOpportunities),
        })
      ),
    }
  }
  return block
}

// A Strapi CD_* entry becomes a text section with its blocks
const toTextSection = (attributes) => {
  const section = { ...attributes }
  STRAPI_META_FIELDS.forEach((field) => delete section[field])
  delete section.placeholders
  if (section.blocks) section.blocks = section.blocks.map(toBlock)
  return dropEmpty(section)
}

const fetchSection = async (strapiUrl, api, countryCode, locale) => {
  const url = `${strapiUrl}/api/${api}?filters[countryCode][$eq]=${countryCode}&${BLOCKS_POPULATE}`
  const res = await axios.get(`${url}&locale=${locale}`)
  let entry = res.data?.data?.[0]
  if (!entry && locale !== 'en') {
    const fallback = await axios.get(`${url}&locale=en`)
    entry = fallback.data?.data?.[0]
  }
  return entry ? toTextSection(entry.attributes) : null
}

const fetchStrapiText = async (countryCode, locale) => {
  const strapiUrl = getCountryDashboardStrapiUrl()
  const keys = Object.keys(CD_SECTIONS)
  const sections = await Promise.all(
    keys.map((key) =>
      fetchSection(strapiUrl, CD_SECTIONS[key], countryCode, locale)
    )
  )
  return keys.reduce((text, key, i) => {
    if (sections[i]) text[key] = sections[i]
    return text
  }, {})
}

// A section found in Strapi replaces the JSON section, keeping the JSON chart
// fields; sections missing from Strapi (e.g. not migrated yet) stay from JSON
const mergeText = (jsonText = {}, strapiText) => {
  const text = { ...jsonText }
  Object.entries(strapiText).forEach(([key, section]) => {
    const jsonSection = jsonText[key]
    const chartFields =
      jsonSection && typeof jsonSection === 'object'
        ? dropEmpty(
            Object.fromEntries(JSON_ONLY_FIELDS.map((f) => [f, jsonSection[f]]))
          )
        : {}
    text[key] = { ...section, ...chartFields }
  })
  return text
}

const useCountryData = () => {
  const router = useRouter()
  const { countryCode } = router.query
  const locale = router.locale || 'en'
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!countryCode) {
      setLoading(false)
      return
    }

    let cancelled = false
    setData(null)
    setLoading(true)

    const load = async () => {
      let fileData = null
      try {
        const res = await axios.get(`/data/countries/${countryCode}.json`)
        fileData = res.data
      } catch {
        // No JSON file: not one of the custom country dashboards
      }

      if (fileData) {
        try {
          const strapiText = await fetchStrapiText(countryCode, locale)
          fileData = { ...fileData, text: mergeText(fileData.text, strapiText) }
        } catch (error) {
          // Keep the JSON text if Strapi is unreachable
          console.error('Error fetching country dashboard content:', error)
        }
      }

      if (!cancelled) {
        setData(fileData)
        setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [countryCode, locale])

  return { data, loading }
}

export default useCountryData
