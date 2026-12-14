import { ArrowLeftIcon, MapPinIcon, PhoneIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDateTime, formatQuantity } from '@/lib/format'
import { itemName, type DispatchOrder } from './dispatch-schema'

/** Detalle del pedido: qué productos y cuántos salen, y a dónde. Sin montos. */
export function DispatchDetail({ order, onBack }: { order: DispatchOrder; onBack: () => void }) {
  const place = [order.customer_address, order.customer_department].filter(Boolean).join(', ')
  return (
    <Card className="gap-3 p-4">
      <Button variant="ghost" size="sm" className="self-start lg:hidden" onClick={onBack}>
        <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
        Pedidos
      </Button>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold break-words">
          <span className="font-mono">{order.sale_number}</span> · {order.customer_name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {order.warehouse_name} · confirmado el {formatDateTime(order.order_date)}
        </p>
      </div>
      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
        {order.customer_phone ? (
          <li className="flex items-center gap-2">
            <PhoneIcon className="size-4 shrink-0" aria-hidden="true" />
            <a href={`tel:${order.customer_phone}`} className="text-primary hover:underline">
              {order.customer_phone}
            </a>
          </li>
        ) : null}
        {place ? (
          <li className="flex items-start gap-2">
            <MapPinIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="break-words">{place}</span>
          </li>
        ) : null}
        {!order.customer_phone && !place ? <li>Sin teléfono ni dirección registrados.</li> : null}
      </ul>
      <h3 className="text-sm font-semibold">Productos a preparar</h3>
      <ul className="flex flex-col divide-y text-sm" aria-label="Productos del pedido">
        {order.items.map((i) => (
          <li key={i.sale_item_id} className="flex items-baseline justify-between gap-3 py-2">
            <span className="min-w-0">
              <span className="break-words">{itemName(i)}</span>
              {i.sku ? <span className="block font-mono text-xs text-muted-foreground">{i.sku}</span> : null}
              {i.item_type === 'service' ? <span className="block text-xs text-muted-foreground">Servicio: no sale de bodega</span> : null}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">× {formatQuantity(i.quantity)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
