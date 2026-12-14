import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { parseModules } from '@/config/modules'
import { useActiveBusiness } from '@/features/business/business-context'
import { formatTodayLong } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useOperationalQuery } from './dashboard-queries'
import { PanelError, PanelSkeleton, StatSkeletons } from './dashboard-ui'
import { FinancialSection } from './financial-section'
import { LowStockCard } from './low-stock-card'
import { ProductMixCard } from './product-mix-card'
import type { TopDays } from './schemas'
import { TodayKpis } from './today-kpis'
import { TopSellingCard } from './top-selling-card'

/** Dashboard en `/`. Operativo para todos; financiero y ventas por día solo dueño/admin (la demo lo hace cumplir). */
export default function DashboardPage() {
  const { org, role } = useActiveBusiness()
  const isManager = role !== 'staff'
  const modules = parseModules(org.modules)
  const [days, setDays] = useState<TopDays>(30)
  const ops = useOperationalQuery(org.id, days)
  const data = ops.data

  const links = {
    drafts: isManager && modules.ventas ? '/ventas?estado=draft' : undefined,
    promotions: modules.promociones ? '/promociones' : undefined,
    inventory: modules.inventario ? '/inventario' : undefined,
  }
  const cta = modules.ventas ? (isManager ? { to: '/ventas/nueva', text: 'Nueva venta' } : { to: '/despacho', text: 'Ir a despacho' }) : null

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{formatTodayLong()}</p>
        </div>
        {cta ? (
          <Link to={cta.to} className={cn(buttonVariants())}>
            {isManager ? <PlusIcon data-icon="inline-start" aria-hidden="true" /> : null}
            {cta.text}
          </Link>
        ) : null}
      </header>

      <section aria-labelledby="hoy-titulo" className="flex flex-col gap-3">
        <h2 id="hoy-titulo" className="text-base font-semibold">
          Hoy
        </h2>
        {ops.isError && !data ? (
          <PanelError error={ops.error} onRetry={() => void ops.refetch()} />
        ) : !data ? (
          <StatSkeletons count={4} className="grid grid-cols-2 gap-3 lg:grid-cols-4" />
        ) : (
          <TodayKpis data={data} canSeeAmounts={isManager} links={links} />
        )}
      </section>

      {isManager ? <FinancialSection orgId={org.id} /> : null}

      <section aria-label="Inventario y ventas" className="flex flex-col gap-4">
        {ops.isError && !data ? null : !data ? (
          <PanelSkeleton height="h-64" />
        ) : (
          <div className={cn('grid gap-4 lg:grid-cols-2', ops.isPlaceholderData && 'opacity-60')}>
            {!isManager ? <ProductMixCard items={data.top_selling_items} days={days} /> : null}
            <LowStockCard items={data.low_stock_items} inventoryHref={links.inventory} />
            <TopSellingCard items={data.top_selling_items} days={days} onDays={setDays} />
          </div>
        )}
      </section>
    </div>
  )
}
