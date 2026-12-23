import axios from 'axios'
import { SITE_URL } from '../components/seo'
import { getStrapiUrl } from '../utils/misc'

// Public pages listed in the main navigation
const STATIC_PATHS = [
  '/',
  '/knowledge-hub',
  '/knowledge/case-studies',
  '/knowledge/learning-centre',
  '/data/maps',
  '/country-dashboard',
  '/community-hub',
  '/experts',
  '/events',
  '/cop',
  '/forum',
  '/partnership',
  '/help-center',
]

// Resource types with a public detail page at /{type}/{id}
const RESOURCE_TOPICS = [
  'initiative',
  'action_plan',
  'policy',
  'technical_resource',
  'financing_resource',
  'technology',
  'event',
  'case_study',
  'data_catalog',
  'project',
]

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const toLastmod = (date) => {
  const parsed = date && new Date(date)
  return parsed && !isNaN(parsed) ? parsed.toISOString().slice(0, 10) : null
}

const fetchResources = async (apiUrl) => {
  const responses = await Promise.all(
    RESOURCE_TOPICS.map((topic) =>
      axios
        .get(`${apiUrl}/browse`, { params: { topic, limit: 10000 } })
        .then((res) => res.data?.results || [])
        .catch((error) => {
          console.error(`Sitemap: error fetching ${topic}:`, error.message)
          return []
        })
    )
  )
  return responses.flat().map((resource) => ({
    path: `/${resource.type.replace(/_/g, '-')}/${resource.id}`,
    lastmod: toLastmod(resource.modified || resource.created),
  }))
}

const fetchStrapiEntries = async (api, toPath) => {
  try {
    const res = await axios.get(`${getStrapiUrl()}/api/${api}`, {
      params: {
        locale: 'en',
        'fields[0]': 'slug',
        'fields[1]': 'updatedAt',
        'pagination[pageSize]': 500,
      },
    })
    return (res.data?.data || []).map(({ id, attributes }) => ({
      path: toPath(id, attributes.slug),
      lastmod: toLastmod(attributes.updatedAt),
    }))
  } catch (error) {
    console.error(`Sitemap: error fetching ${api}:`, error.message)
    return []
  }
}

export async function getServerSideProps({ req, res }) {
  const protocol = (req.headers['x-forwarded-proto'] || 'http').split(',')[0]
  const apiUrl = process.env.REACT_APP_FEENV
    ? 'https://unep-gpml.akvotest.org/api'
    : `${protocol}://${req.headers.host}/api`

  const [resources, pages, posts] = await Promise.all([
    fetchResources(apiUrl),
    fetchStrapiEntries('pages', (id, slug) => `/page/${slug}`),
    fetchStrapiEntries('posts', (id, slug) => `/post/${id}-${slug}`),
  ])

  const urls = [
    ...STATIC_PATHS.map((path) => ({ path })),
    ...pages,
    ...posts,
    ...resources,
  ]

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ path, lastmod }) =>
      `  <url><loc>${escapeXml(SITE_URL + path)}</loc>${
        lastmod ? `<lastmod>${lastmod}</lastmod>` : ''
      }</url>`
  )
  .join('\n')}
</urlset>
`

  res.setHeader('Content-Type', 'text/xml')
  // Rebuilt at most once an hour: it calls the API for every resource type
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=3600, stale-while-revalidate=86400'
  )
  res.write(sitemap)
  res.end()

  return { props: {} }
}

export default function Sitemap() {
  return null
}
