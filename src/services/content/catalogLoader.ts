import type { ContentCatalog } from '@/data/catalog'

let catalogPromise: Promise<ContentCatalog> | null = null

export const loadCatalog = (): Promise<ContentCatalog> => {
  catalogPromise ??= import('@/data/catalog').then((module) => module.buildCatalog())
  return catalogPromise
}

export const preloadCatalog = (): void => {
  void loadCatalog()
}
