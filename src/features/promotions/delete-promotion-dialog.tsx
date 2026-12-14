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
import { promotionError } from './errors'
import { usePromotionMutations } from './promotion-queries'
import type { PromotionRow } from './types'

type Props = { orgId: string; promotion: PromotionRow | null; onClose: () => void }

export function DeletePromotionDialog({ orgId, promotion, onClose }: Props) {
  const { remove } = usePromotionMutations(orgId)

  async function confirm() {
    if (!promotion) return
    try {
      await remove.mutateAsync(promotion.id)
      toast.success('Promoción borrada.')
    } catch (e) {
      toast.error(promotionError(e))
    }
    onClose()
  }

  return (
    <AlertDialog open={promotion !== null} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Borrar esta promoción?</AlertDialogTitle>
          <AlertDialogDescription>
            {promotion ? `«${promotion.name}» no se ha usado en ninguna venta. Se borra para siempre; si prefieres conservarla, desactívala.` : null}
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
            {remove.isPending ? 'Borrando…' : 'Borrar promoción'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
