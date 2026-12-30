import Head from 'next/head'
import { useRouter } from 'next/router'

export const SITE_NAME = 'Global Plastics Hub'
export const SITE_URL = 'https://globalplasticshub.org'
export const DEFAULT_DESCRIPTION =
  'The Global Plastics Hub is the largest global platform for technical resources, integrated data, and collaborative action on plastic pollution.'
const DEFAULT_IMAGE = `${SITE_URL}/android-chrome-512x512.png`
const SITE_LOCALES = ['en', 'fr', 'es']

// Plain text of at most maxLength characters, cut at a word boundary, for
// meta descriptions (search results show about 155-160 characters)
export const toMetaDescription = (text, maxLength = 158) => {
  const plain = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (plain.length <= maxLength) return plain
  const sliced = plain.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced}…`
}

const absoluteUrl = (url) => {
  if (!url || url === 'None') return null
  if (/^https?:\/\//.test(url)) return url
  return `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

// English has no locale prefix: / and /fr for the home page
const localizedUrl = (locale, path) => {
  const prefix = locale === 'en' ? '' : `/${locale}`
  if (path === '/') return `${SITE_URL}${prefix || '/'}`
  return `${SITE_URL}${prefix}${path}`
}

/**
 * Site wide defaults, overridden per page by Seo (the tags share keys)
 */
export const DefaultSeo = () => (
  <Head>
    <title key="title">{SITE_NAME}</title>
    <meta key="description" name="description" content={DEFAULT_DESCRIPTION} />
    <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
    <meta key="og:type" property="og:type" content="website" />
    <meta key="og:title" property="og:title" content={SITE_NAME} />
    <meta
      key="og:description"
      property="og:description"
      content={DEFAULT_DESCRIPTION}
    />
    <meta key="og:image" property="og:image" content={DEFAULT_IMAGE} />
    <meta key="twitter:card" name="twitter:card" content="summary" />
  </Head>
)

/**
 * Title, description, social sharing tags, canonical URL and language
 * alternates of a page. The canonical URL always points to production, so
 * pages on the test site are not seen as duplicates.
 */
const Seo = ({
  title,
  description,
  image,
  type = 'website',
  path,
  canonical = true,
  noindex = false,
}) => {
  const router = useRouter()
  const locale = SITE_LOCALES.includes(router.locale) ? router.locale : 'en'
  const pagePath = path || router.asPath.split(/[?#]/)[0]
  const url = localizedUrl(locale, pagePath)
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME
  const metaDescription = description
    ? toMetaDescription(description)
    : DEFAULT_DESCRIPTION
  const imageUrl = absoluteUrl(image)

  return (
    <Head>
      <title key="title">{fullTitle}</title>
      <meta key="description" name="description" content={metaDescription} />
      {noindex && <meta key="robots" name="robots" content="noindex" />}
      {canonical && <link key="canonical" rel="canonical" href={url} />}
      {canonical &&
        SITE_LOCALES.map((alt) => (
          <link
            key={`hreflang-${alt}`}
            rel="alternate"
            hrefLang={alt}
            href={localizedUrl(alt, pagePath)}
          />
        ))}
      {canonical && (
        <link
          key="hreflang-x-default"
          rel="alternate"
          hrefLang="x-default"
          href={localizedUrl('en', pagePath)}
        />
      )}
      <meta key="og:type" property="og:type" content={type} />
      <meta key="og:title" property="og:title" content={title || SITE_NAME} />
      <meta
        key="og:description"
        property="og:description"
        content={metaDescription}
      />
      {canonical && <meta key="og:url" property="og:url" content={url} />}
      <meta
        key="og:image"
        property="og:image"
        content={imageUrl || DEFAULT_IMAGE}
      />
      <meta
        key="twitter:card"
        name="twitter:card"
        content={imageUrl ? 'summary_large_image' : 'summary'}
      />
    </Head>
  )
}

export default Seo
