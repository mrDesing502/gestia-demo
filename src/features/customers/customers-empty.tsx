import { UsersIcon } from 'lucide-react'

/** Panel derecho de escritorio cuando aún no se eligió un cliente. */
export default function CustomersEmpty() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
      <UsersIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">Elige un cliente</p>
      <p className="max-w-sm text-sm text-muted-foreground">Verás sus datos, notas e historial aquí.</p>
    </div>
  )
}
