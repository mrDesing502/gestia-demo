import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme-toggle'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { SearchPaletteProvider } from '@/features/search/search-palette-context'
import { SearchTrigger } from '@/features/search/search-trigger'
import { BottomNav } from './bottom-nav'
import { SidebarContent } from './sidebar-content'

export function AppShell() {
  const [moreOpen, setMoreOpen] = useState(false)
  return (
    <SearchPaletteProvider>
    <div className="min-h-[calc(100svh-2.5rem)] lg:pl-56">
      <aside className="fixed inset-y-0 top-10 left-0 z-20 hidden w-56 border-r border-sidebar-border lg:block">
        <SidebarContent />
      </aside>
      <div className="fixed right-2 top-12 z-10 flex items-center gap-1 lg:hidden">
        <ThemeToggle className="border border-border bg-background text-foreground shadow-xs" />
        <SearchTrigger compact className="border border-border bg-background text-foreground shadow-xs" />
      </div>
      <main id="contenido" className="mx-auto w-full max-w-7xl p-4 pb-24 pt-14 lg:p-6 lg:pb-6">
        <Outlet />
      </main>
      <BottomNav onMore={() => setMoreOpen(true)} />
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground [&>button]:text-sidebar-foreground">
          <SheetHeader className="sr-only">
            <SheetTitle>Menú</SheetTitle>
            <SheetDescription>Módulos, negocio y cuenta</SheetDescription>
          </SheetHeader>
          <SidebarContent onNavigate={() => setMoreOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
    </SearchPaletteProvider>
  )
}
