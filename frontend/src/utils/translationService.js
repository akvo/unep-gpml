import humps from 'humps'
import api from './api'

class TranslationService {
  constructor() {
    this.cache = new Map()
  }

  async getTranslatedResources(
    resources,
    language,
    fields = ['title', 'summary']
  ) {
    if (!resources || resources.length === 0 || language === 'en') {
      return resources
    }

    try {
      const topics = resources.map((r) => `${r.type}:${r.id}`).join(',')

      const existingTranslations = await this.fetchBulkTranslations(
        topics,
        language,
        fields
      )
      const translationMap = new Map()
      existingTranslations.forEach((trans) => {
        translationMap.set(`${trans.topicType}:${trans.topicId}`, trans.content)
      })

      const translatedResources = resources.map((resource) => {
        const key = `${resource.type}:${resource.id}`
        const translation = translationMap.get(key)

        if (translation) {
          const translatedFields = {}
          fields.forEach((field) => {
            if (translation[field]) {
              if (Array.isArray(translation[field])) {
                if (translation[field].length > 0) {
                  translatedFields[field] = translation[field]
                }
              } else if (
                typeof translation[field] === 'string' &&
                translation[field].trim() !== ''
              ) {
                translatedFields[field] = translation[field]
              }
            }
          })
          return {
            ...resource,
            ...translatedFields,
          }
        }

        return resource
      })

      return translatedResources
    } catch (error) {
      console.error('Error in translation process:', error)
      return resources
    }
  }

  async fetchBulkTranslations(topics, language, fields) {
    try {
      const params = new URLSearchParams({
        topics,
        language,
        // The query string is built by hand, so the api client does not
        // decamelize it: send the snake_case names the backend stores
        fields: fields.map((field) => humps.decamelize(field)).join(','),
      })

      const response = await api.get(`/bulk-translations?${params.toString()}`)
      return response.data.translations || []
    } catch (error) {
      console.error('Error fetching translations:', error)
      return []
    }
  }

  clearCache() {
    this.cache.clear()
  }
}

export default new TranslationService()
