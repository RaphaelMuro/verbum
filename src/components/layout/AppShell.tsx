import { Suspense, useCallback, useEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useMatches } from 'react-router'
import { BottomNav } from '@/components/navigation/BottomNav'
import { Sidebar } from '@/components/navigation/Sidebar'
import { MobileTopBar } from '@/components/layout/MobileTopBar'
import { UpdatePrompt } from '@/components/layout/UpdatePrompt'
import { SearchPalette } from '@/components/search/SearchPalette'
import { PageSkeleton } from '@/components/ui/States'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useStartupTasks } from '@/app/useStartupTasks'
import { RouteErrorBoundary } from '@/components/layout/RouteErrorBoundary'
import { cx } from '@/utils/cx'

interface RouteHandle {
  immersive?: boolean
  wide?: boolean
}

export const AppShell = () => {
  const [searchOpen, setSearchOpen] = useState(false)
  const matches = useMatches()
  const handle = (matches[matches.length - 1]?.handle ?? {}) as RouteHandle
  const immersive = handle.immersive === true
  const openSearch = useCallback(() => setSearchOpen(true), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  useStartupTasks()
  useHotkeys({ 'mod+k': openSearch, '/': openSearch })

  useEffect(() => {
    const onOpen = () => setSearchOpen(true)
    window.addEventListener('verbum:open-search', onOpen)
    return () => window.removeEventListener('verbum:open-search', onOpen)
  }, [])

  return (
    <div className="flex min-h-dvh">
      <a href="#conteudo" className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Pular para o conteúdo
      </a>
      {!immersive && <Sidebar onOpenSearch={openSearch} />}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        {!immersive && <MobileTopBar onOpenSearch={openSearch} />}
        <main id="conteudo" className={cx('mx-auto w-full flex-1 px-4 pt-5 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12', immersive ? 'max-w-3xl pb-8' : 'pb-nav', !immersive && (handle.wide === true ? 'max-w-[90rem]' : 'max-w-6xl'))}>
          <RouteErrorBoundary>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </RouteErrorBoundary>
        </main>
      </div>
      {!immersive && <BottomNav />}
      <UpdatePrompt />
      <SearchPalette open={searchOpen} onClose={closeSearch} />
      <ScrollRestoration />
    </div>
  )
}
