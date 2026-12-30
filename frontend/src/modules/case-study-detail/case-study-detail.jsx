import Image from 'next/image'
import Link from 'next/link'
import classNames from 'classnames'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { Row, Skeleton } from 'antd'
import { Trans } from '@lingui/macro'
import { Calendar, LinkIcon, LocationPin } from '../../components/icons'
import ResourceCards from '../../components/resource-cards/resource-cards'
import { UIStore } from '../../store'
import api from '../../utils/api'
import { lifecycleStageTags } from '../../utils/misc'
import translationService from '../../utils/translationService'
import { AdminDropdown } from '../project-detail/project-detail'
import projectStyles from '../project-detail/style.module.scss'
import styles from './style.module.scss'

export const CASE_STUDY_TRANSLATABLE_FIELDS = [
  'title',
  'summary',
  'plasticPollutionChallenges',
  'interventions',
  'successStories',
  'lessonsLearned',
]

const connectionLabels = {
  donor: 'Donors',
  implementor: 'Implementing Partners',
  partner: 'Partners',
  owner: 'Owners',
}

const isLifecycleTag = (tag) =>
  lifecycleStageTags.some((stage) => stage.toLowerCase() === tag.toLowerCase())

const CaseStudyDetail = ({ data: inData, isModal, setVisible }) => {
  const router = useRouter()
  const [data, setData] = useState(inData)
  const [loading, setLoading] = useState(isModal)
  const {
    profile,
    countries,
    regionOptions,
    transnationalOptions,
  } = UIStore.useState((s) => ({
    profile: s.profile,
    countries: s.countries,
    regionOptions: s.regionOptions,
    transnationalOptions: s.transnationalOptions,
  }))

  // The modal only gets the card data: load the full case study
  useEffect(() => {
    const fetchCaseStudy = async () => {
      if (!isModal) return
      try {
        const res = await api.get(`/detail/case_study/${inData.id}`)
        let detailData = res.data
        if (router.locale !== 'en') {
          try {
            const translated = await translationService.getTranslatedResources(
              [{ ...detailData, type: 'case_study' }],
              router.locale,
              CASE_STUDY_TRANSLATABLE_FIELDS
            )
            detailData = { ...detailData, ...translated[0] }
          } catch (error) {
            console.error('Translation error:', error)
          }
        }
        setData(detailData)
      } catch (error) {
        console.error('Error fetching case study details:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCaseStudy()
  }, [isModal, inData?.id, router.locale])

  const countryNames = (data?.geoCoverageCountries || [])
    .map((id) => countries?.find((country) => country.id === id)?.name)
    .filter(Boolean)
  const regionNames = (data?.geoCoverageCountryGroups || [])
    .map(
      (id) =>
        [...(regionOptions || []), ...(transnationalOptions || [])].find(
          (group) => group.id === id
        )?.name
    )
    .filter(Boolean)
  const location =
    data?.geoCoverageType === 'global'
      ? 'Global'
      : [...countryNames, ...regionNames].join(', ') || data?.geoCoverageType

  const tags = data?.tags || []
  const lifecycleTagsToShow = tags.filter((item) => isLifecycleTag(item.tag))
  const tagsToShow = tags.filter((item) => !isLifecycleTag(item.tag))

  const groupedConnections = {}
  data?.entityConnections?.forEach((it) => {
    if (!groupedConnections[it.role]) groupedConnections[it.role] = []
    groupedConnections[it.role].push(it)
  })

  const canEdit =
    profile?.reviewStatus === 'APPROVED' &&
    (profile?.role === 'ADMIN' || data?.owners?.includes(profile?.id))

  const sections = [
    { key: 'summary', title: <Trans>Description</Trans> },
    {
      key: 'plasticPollutionChallenges',
      title: <Trans>Plastic Pollution Challenges</Trans>,
    },
    { key: 'interventions', title: <Trans>Interventions</Trans> },
    { key: 'successStories', title: <Trans>Success Stories</Trans> },
    { key: 'lessonsLearned', title: <Trans>Lessons Learned</Trans> },
  ].filter(({ key }) => data?.[key])

  const handleTagClick = () => {
    if (isModal) {
      setVisible(false)
    }
  }

  const renderTags = (items) => (
    <div className="tag-list">
      {items.map((tag) => (
        <div className="tag-item" key={tag?.tag}>
          <Link href={`/knowledge-hub?tag=${tag.tag}`} onClick={handleTagClick}>
            <div className="label">
              <span>{tag?.tag || ''}</span>
            </div>
          </Link>
        </div>
      ))}
    </div>
  )

  return (
    <div className={classNames(projectStyles.detailView, styles.caseStudy)}>
      <div className={classNames('container', { isModal })}>
        <div className="head">
          <h5 className="h-caps-m">
            <Trans>Case Study</Trans>
          </h5>
          {data?.reviewStatus === 'SUBMITTED' && (
            <div className="pending">
              <h5>Pending Approval</h5>
            </div>
          )}
          <h1 className="h-xxl">{data?.title}</h1>
          <div className="meta">
            {location && (
              <div className="item location">
                <LocationPin />
                <span>{location}</span>
              </div>
            )}
            {data?.publishYear && (
              <div className="item date">
                <Calendar />
                <span>{data.publishYear}</span>
              </div>
            )}
            {data?.url && (
              <a href={data.url} target="_blank" rel="noreferrer">
                <div className="item link">
                  <LinkIcon />
                  <span>{data.url}</span>
                </div>
              </a>
            )}
            {canEdit && <AdminDropdown {...{ data }} />}
          </div>
        </div>
        {loading && (
          <Row style={{ margin: '20px 40px' }} gutter={{ lg: 24 }}>
            <Skeleton paragraph={{ rows: 7 }} active />
          </Row>
        )}
        {!loading && (
          <>
            {data?.image && (
              <div className="cover-img">
                <img src={data.image} alt={data?.title} />
              </div>
            )}
            {sections.map(({ key, title }) => (
              <div key={key}>
                <h3 className="h-m w-bold">{title}</h3>
                <p className="two-cols section-text">{data[key]}</p>
              </div>
            ))}
            {Object.keys(groupedConnections).length > 0 && (
              <div className="grouped-connections">
                {Object.keys(groupedConnections).map((groupKey) => (
                  <div className="group" key={groupKey}>
                    <h3 className="h-m w-bold">{connectionLabels[groupKey]}</h3>
                    {groupedConnections[groupKey].map((it) => (
                      <Link href={`/organisation/${it.entityId}`} key={it.id}>
                        <div className="org-item">
                          {it.image && (
                            <Image
                              alt={it.entity}
                              src={it.image}
                              width={60}
                              height={60}
                              objectFit="contain"
                            />
                          )}
                          <span>{it.entity}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <div className="cols">
              <div className="col">
                <h3 className="h-m w-bold">
                  <Trans>Life Cycle Stage</Trans>
                </h3>
                {renderTags(lifecycleTagsToShow)}
              </div>
              <div className="col">
                <h3 className="h-m w-bold">
                  <Trans>Tags</Trans>
                </h3>
                {renderTags(tagsToShow)}
              </div>
            </div>
            {data?.relatedContent?.length > 0 && (
              <div className="cols">
                <div className="col" style={{ marginTop: '20px' }}>
                  <h3 className="h-m w-bold">
                    <Trans>Related documents</Trans>
                  </h3>
                  <div className="section section-related-content">
                    <div className="resource-cards-wrapper">
                      <div className="related-content-container">
                        <ResourceCards
                          items={data.relatedContent}
                          showMoreCardAfter={20}
                          showMoreCardHref={'/knowledge/library'}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default CaseStudyDetail
