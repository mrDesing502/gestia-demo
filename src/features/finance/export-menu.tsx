import { DownloadIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { errorMessage } from '@/lib/errors'
import { downloadCsv, exportFileName, movementsCsv, periodLabel, summaryCsv } from './finance-export'
import { fetchAllMovements } from './finance-queries'
import type { FinanceFilters } from './types'

type Props = { orgId: string; businessName: string; filters: FinanceFilters }

/** «Exportar» en Finanzas: movimientos o resumen en CSV, con los filtros activos. */
export function ExportMenu({ orgId, businessName, filters }: Props) {
  const [busy, setBusy] = useState(false)

  async function run(kind: 'movimientos' | 'resumen') {
    setBusy(true)
    try {
      // El resumen ignora el filtro de tipo, igual que los totales: muestra ingresos y egresos a la vez.
      const rows = await fetchAllMovements(orgId, kind === 'resumen' ? { ...filters, type: null } : filters)
      const csv = kind === 'movimientos' ? movementsCsv(rows) : summaryCsv(rows, businessName, filters)
      downloadCsv(csv, exportFileName(kind, businessName))
      toast.success(kind === 'movimientos' ? `Exportaste ${rows.length} ${rows.length === 1 ? 'movimiento' : 'movimientos'}` : 'Exportaste el resumen')
    } catch (e) {
      toast.error(`No pudimos exportar. ${errorMessage(e)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={busy}>
          {busy ? (
            <Loader2Icon data-icon="inline-start" className="animate-spin" aria-hidden="true" />
          ) : (
            <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          )}
          {busy ? 'Exportando…' : 'Exportar'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal text-muted-foreground">{periodLabel(filters)} · con los filtros activos</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void run('movimientos')}>Movimientos (CSV)</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void run('resumen')}>Resumen por mes, categoría y método (CSV)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
