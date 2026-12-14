import { ConstructionIcon } from 'lucide-react'

export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-16 text-center shadow-card dark:shadow-none">
        <ConstructionIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">Próximamente</p>
        <p className="max-w-sm text-sm text-muted-foreground">Estamos construyendo esta pantalla. Mientras tanto, el resto de Gestia ya funciona.</p>
      </div>
    </section>
  )
}
