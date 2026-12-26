import { useEffect } from 'react'
import { applySeo, type PageSeo } from '../seo'

export function usePageSeo(page: PageSeo) {
  useEffect(() => {
    applySeo(page)
  }, [page])
}
