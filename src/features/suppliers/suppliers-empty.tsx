import { FactoryIcon } from 'lucide-react'

/** Panel derecho de escritorio cuando aún no se eligió un proveedor. */
export default function SuppliersEmpty() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
      <FactoryIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">Elige un proveedor</p>
      <p className="max-w-sm text-sm text-muted-foreground">Verás sus datos de contacto y notas aquí.</p>
    </div>
  )
}
