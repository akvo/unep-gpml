import { SITE_URL } from '../components/seo'

// Member profiles, pages behind a login and search results, in every language
const PRIVATE_PATHS = [
  '/stakeholder/',
  '/organisation/',
  '/workspace',
  '/profile',
  '/admin',
  '/edit',
  '/add-content',
  '/flexible-forms',
  '/onboarding',
  '/entity-signup',
  '/login',
  '/unsubscribe-chat',
  '/search',
]
const LOCALE_PREFIXES = ['', '/fr', '/es']

export async function getServerSideProps({ res }) {
  res.setHeader('Content-Type', 'text/plain')

  // Only production is indexed: test and staging would duplicate its content
  const robotsTxt =
    process.env.NEXT_PUBLIC_ENV === 'prod'
      ? [
          'User-agent: *',
          ...LOCALE_PREFIXES.flatMap((prefix) =>
            PRIVATE_PATHS.map((path) => `Disallow: ${prefix}${path}`)
          ),
          '',
          `Sitemap: ${SITE_URL}/sitemap.xml`,
        ].join('\n')
      : ['User-agent: *', 'Disallow: /'].join('\n')

  res.write(`${robotsTxt}\n`)
  res.end()

  return { props: {} }
}

export default function Robots() {
  return null
}
