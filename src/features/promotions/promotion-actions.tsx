import { PencilIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { promotionError } from './errors'
import { usePromotionMutations } from './promotion-queries'
import type { PromotionRow } from './types'

type Props = { orgId: string; row: PromotionRow; onEdit: (row: PromotionRow) => void; onDelete: (row: PromotionRow) => void }

/** Editar, activar/desactivar y borrar. Una promoción con usos no se borra: se desactiva. Solo se muestra a owner/admin. */
export function PromotionActions({ orgId, row, onEdit, onDelete }: Props) {
  const { setActive } = usePromotionMutations(orgId)
  const used = row.uses_count > 0

  async function toggle() {
    try {
      await setActive.mutateAsync({ id: row.id, active: !row.is_active })
      toast.success(row.is_active ? 'Promoción desactivada.' : 'Promoción activada.')
    } catch (e) {
      toast.error(promotionError(e))
    }
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button variant="ghost" size="sm" disabled={setActive.isPending} onClick={() => void toggle()}>
        {row.is_active ? 'Desactivar' : 'Activar'}
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Editar ${row.name}`} onClick={() => onEdit(row)}>
        <PencilIcon aria-hidden="true" />
      </Button>
      {used ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Borrar ${row.name} (no disponible: ya se usó)`}
          aria-disabled="true"
          title="Ya se usó en ventas: desactívala en lugar de borrarla."
          className="opacity-50"
          onClick={() => toast.info('Ya se usó en ventas: desactívala en lugar de borrarla.')}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      ) : (
        <Button variant="ghost" size="icon-sm" aria-label={`Borrar ${row.name}`} onClick={() => onDelete(row)}>
          <Trash2Icon aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
