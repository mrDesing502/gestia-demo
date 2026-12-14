import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StickyNoteIcon, ShoppingCartIcon } from 'lucide-react'
import { FormAlert } from '@/components/form-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { errorMessage } from '@/lib/errors'
import { formatDateTime, formatGTQ } from '@/lib/format'
import { useJourneyQuery } from './customer-queries'
import { isNoteType, JOURNEY_PAGE_SIZE, NOTE_TYPE_LABELS, SALE_STATUS_LABELS, type JourneyEvent } from './types'

type Tab = 'all' | 'note' | 'sale'

const SALE_SUMMARY = /^Venta (\S+) \(\w+\)$/

function EventRow({ ev, showAmounts }: { ev: JourneyEvent; showAmounts: boolean }) {
  const isSale = ev.event_category === 'sale'
  const Icon = isSale ? ShoppingCartIcon : StickyNoteIcon
  const number = isSale ? SALE_SUMMARY.exec(ev.summary ?? '')?.[1] : undefined
  const label = isSale ? 'Venta' : isNoteType(ev.event_subtype) ? NOTE_TYPE_LABELS[ev.event_subtype] : 'Nota'
  return (
    <li className="flex gap-3 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium">{label}</span>
          {isSale && ev.status ? <Badge variant="secondary">{SALE_STATUS_LABELS[ev.status] ?? ev.status}</Badge> : null}
          <span className="text-xs text-muted-foreground">{ev.created_at ? formatDateTime(ev.created_at) : '—'}</span>
        </div>
        {isSale && ev.event_id && showAmounts ? (
          <Link to={`/ventas/${ev.event_id}`} className="text-sm font-medium text-primary hover:underline">
            {number ? `Venta ${number}` : ev.summary}
          </Link>
        ) : (
          <p className="text-sm break-words whitespace-pre-wrap">{number ? `Venta ${number}` : ev.summary}</p>
        )}
        {isSale && showAmounts && ev.amount !== null ? <p className="text-sm text-muted-foreground tabular-nums">{formatGTQ(ev.amount)}</p> : null}
      </div>
    </li>
  )
}

type Props = { orgId: string; customerId: string; showSales: boolean }

export function CustomerJourney({ orgId, customerId, showSales }: Props) {
  const [tab, setTab] = useState<Tab>('all')
  const [limit, setLimit] = useState(JOURNEY_PAGE_SIZE)
  const category = tab === 'all' ? null : tab
  const journey = useJourneyQuery(orgId, customerId, category, limit)
  const rows = journey.data?.rows ?? []
  const total = journey.data?.total ?? 0

  return (
    <Card className="gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold">Actividad</h2>
        <Tabs
          value={tab}
          onValueChange={(v) => {
            setTab(v === 'note' || v === 'sale' ? v : 'all')
            setLimit(JOURNEY_PAGE_SIZE)
          }}
        >
          <TabsList aria-label="Filtrar historial">
            <TabsTrigger value="all">Historial</TabsTrigger>
            <TabsTrigger value="note">Solo notas</TabsTrigger>
            {showSales ? <TabsTrigger value="sale">Solo ventas</TabsTrigger> : null}
          </TabsList>
        </Tabs>
      </div>
      {journey.error ? <FormAlert message={`No pudimos cargar el historial. ${errorMessage(journey.error)}`} /> : null}
      {journey.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando historial">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : journey.data && rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {tab === 'sale' ? 'Este cliente aún no tiene ventas.' : tab === 'note' ? (showSales ? 'Aún no hay notas. Registra la primera arriba.' : 'Aún no hay notas de este cliente.') : 'Todavía no hay actividad con este cliente.'}
        </p>
      ) : journey.data ? (
        <>
          <ul className="divide-y" aria-label="Actividad del cliente">
            {rows.map((ev) => (
              <EventRow key={`${ev.event_category}-${ev.event_id}`} ev={ev} showAmounts={showSales} />
            ))}
          </ul>
          {rows.length < total ? (
            <Button variant="outline" size="sm" className="self-center" onClick={() => setLimit((l) => l + JOURNEY_PAGE_SIZE)}>
              Ver más
            </Button>
          ) : null}
        </>
      ) : null}
    </Card>
  )
}
