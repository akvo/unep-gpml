import React, { memo, useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import NewDetailsView from '../../modules/details-page/view'
import api from '../../utils/api'
import { getTypeByResource } from '../../modules/flexible-forms/view'
import { loadCatalog } from '../../translations/utils'
import Seo from '../../components/seo'
import ProjectDetail from '../../modules/project-detail/project-detail'
import CaseStudyDetail, {
  CASE_STUDY_TRANSLATABLE_FIELDS,
} from '../../modules/case-study-detail/case-study-detail'
import translationService from '../../utils/translationService'
import { LoadingOutlined } from '@ant-design/icons'
import { Trans } from '@lingui/macro'
import styles from './index.module.scss'

const VALID_TYPES = [
  'initiative',
  'action-plan',
  'policy',
  'technical-resource',
  'financing-resource',
  'technology',
  'event',
  'case-study',
  'data-catalog',
  'project',
]

const Details = ({
  data: initialData,
  translations,
  setLoginVisible,
  isAuthenticated,
}) => {
  const router = useRouter()
  const { type, id } = router.query
  // English is rendered on the server as is; other languages are translated
  // in the browser
  const [data, setData] = useState(router.locale === 'en' ? initialData : null)
  const [isLoading, setIsLoading] = useState(router.locale !== 'en')

  useEffect(() => {
    const translateData = async () => {
      if (router.locale !== 'en' && initialData) {
        setIsLoading(true)
        try {
          const dataWithType = {
            ...initialData,
            type: type?.replace('-', '_'),
            id: initialData.id || id,
          }

          const translated = await translationService.getTranslatedResources(
            [dataWithType],
            router.locale,
            type === 'case-study'
              ? CASE_STUDY_TRANSLATABLE_FIELDS
              : ['title', 'summary', 'background', 'purpose', 'highlights']
          )

          setData(translated[0])
        } catch (error) {
          console.error('Translation error:', error)
          setData(initialData)
        }
      } else {
        setData(initialData)
      }
      setIsLoading(false)
    }

    translateData()
  }, [router.locale, initialData, type, id])

  // The tags come from the server data so crawlers and link previews get
  // them without running the page scripts
  const seoData = data || initialData

  return (
    <>
      <Seo
        title={seoData?.title}
        description={
          seoData?.summary || seoData?.abstract || seoData?.description
        }
        image={seoData?.image || seoData?.thumbnail}
        type="article"
        path={`/${type}/${id}`}
      />
      {isLoading || !data ? (
        <div className={styles.loadingContainer}>
          <LoadingOutlined spin /> <Trans>Loading...</Trans>
        </div>
      ) : type === 'project' ? (
        <ProjectDetail
          {...{ data, setLoginVisible, isAuthenticated, isServer: true }}
        />
      ) : type === 'case-study' ? (
        <CaseStudyDetail {...{ data }} />
      ) : (
        <NewDetailsView
          serverData={data}
          serverTranslations={translations}
          type={type}
          id={id}
          setLoginVisible={setLoginVisible}
          isAuthenticated={isAuthenticated}
          isServer={true}
        />
      )}
    </>
  )
}

export default memo(Details)

export async function getServerSideProps(context) {
  const { type, id } = context.query

  const { req } = context

  const forwardedProtos = (req.headers['x-forwarded-proto'] || '').split(',')

  const protocol = forwardedProtos[0] || 'http'

  const baseUrl = `${protocol}://${req.headers.host}/`

  const API_ENDPOINT = process.env.REACT_APP_FEENV
    ? 'https://unep-gpml.akvotest.org/api/'
    : `${baseUrl}/api/`

  if (!VALID_TYPES.includes(type)) {
    return { notFound: true }
  }

  try {
    const dataRes = await api.get(
      `${API_ENDPOINT}detail/${type.replace('-', '_')}/${id}`
    )
    let translationsRes = null
    if (type !== 'project') {
      translationsRes = await api.get(
        `${API_ENDPOINT}/translations/${
          getTypeByResource(type.replace('-', '_')).translations
        }/${id}`
      )
    }
    // console.log(dataRes.data)
    return {
      props: {
        data: dataRes.data,
        translations: translationsRes != null ? translationsRes?.data : null,
        url: baseUrl,
        i18n: await loadCatalog(context.locale),
      },
    }
  } catch (error) {
    if (error?.response?.status === 404) {
      return { notFound: true }
    }
    return {
      props: {
        error: error,
        url: `${API_ENDPOINT}/detail/${type.replace('-', '_')}/${id}`,
      },
    }
  }
}
