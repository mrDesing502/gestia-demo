import { Loader2Icon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'

/** Botón con estado de carga: deshabilitado, con spinner y texto de progreso. */
export function PendingButton({
  pending,
  pendingText,
  children,
  disabled,
  ...props
}: ComponentProps<typeof Button> & { pending: boolean; pendingText: string }) {
  return (
    <Button disabled={disabled || pending} {...props}>
      {pending ? <Loader2Icon data-icon="inline-start" className="animate-spin" aria-hidden="true" /> : null}
      {pending ? pendingText : children}
    </Button>
  )
}
