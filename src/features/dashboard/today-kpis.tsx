import { formatGTQ } from '@/lib/format'
import { Stat } from './dashboard-ui'
import type { OperationalDashboard } from './schemas'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

type Links = { drafts?: string; promotions?: string; inventory?: string }

/** KPIs de hoy. El staff solo ve cuántas ventas hubo: el dashboard operativo no le da el monto y la UI tampoco lo muestra. */
export function TodayKpis({ data, canSeeAmounts, links }: { data: OperationalDashboard; canSeeAmounts: boolean; links: Links }) {
  const sold = data.today_confirmed_sales_count
  const low = data.low_stock_items.length
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {canSeeAmounts ? (
        <Stat label="Vendido hoy" value={formatGTQ(data.today_confirmed_sales_total ?? 0)} hint={plural(sold, 'venta confirmada', 'ventas confirmadas')} />
      ) : (
        <Stat label="Ventas confirmadas hoy" value={String(sold)} hint="Sin montos para tu rol" />
      )}
      <Stat
        label="Borradores pendientes"
        value={String(data.pending_draft_sales_count)}
        hint="Ventas sin confirmar"
        to={links.drafts ? { href: links.drafts, text: 'Ver borradores' } : undefined}
      />
      <Stat
        label="Bajo mínimo"
        value={low === 0 ? '0' : String(low)}
        hint={low === 0 ? 'Todo en orden' : plural(low, 'producto por reponer', 'productos por reponer')}
        tone={low > 0 ? 'text-warning' : undefined}
        to={links.inventory ? { href: links.inventory, text: 'Revisar inventario' } : undefined}
      />
      <Stat
        label="Promociones activas"
        value={String(data.active_promotions_count)}
        to={links.promotions ? { href: links.promotions, text: 'Ver promociones' } : undefined}
      />
    </div>
  )
}
