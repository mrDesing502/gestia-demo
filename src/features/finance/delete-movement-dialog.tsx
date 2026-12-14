import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatDate, formatGTQ } from '@/lib/format'
import { financeError } from './errors'
import { useFinanceMutations } from './finance-queries'
import { MOVEMENT_TYPE_LABELS, type FinanceRow } from './types'

type Props = { orgId: string; movement: FinanceRow | null; onClose: () => void }

export function DeleteMovementDialog({ orgId, movement, onClose }: Props) {
  const { remove } = useFinanceMutations(orgId)

  async function confirm() {
    if (!movement) return
    try {
      await remove.mutateAsync(movement.id)
      toast.success('Movimiento borrado.')
    } catch (e) {
      toast.error(financeError(e))
    }
    onClose()
  }

  return (
    <AlertDialog open={movement !== null} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Borrar este movimiento?</AlertDialogTitle>
          <AlertDialogDescription>
            {movement
              ? `${MOVEMENT_TYPE_LABELS[movement.type]} de ${formatGTQ(movement.amount)} del ${formatDate(movement.movementDate)}: «${movement.description}». Los totales cambiarán y no se puede deshacer.`
              : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Conservar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={remove.isPending}
            onClick={(e) => {
              e.preventDefault()
              void confirm()
            }}
          >
            {remove.isPending ? 'Borrando…' : 'Borrar movimiento'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
