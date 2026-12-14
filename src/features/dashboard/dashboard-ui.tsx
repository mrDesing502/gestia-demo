import { AlertCircleIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

/** Indicador: etiqueta, cifra y una línea de contexto (o enlace). */
export function Stat({ label, value, hint, tone, to }: { label: string; value: string; hint?: ReactNode; tone?: string; to?: { href: string; text: string } }) {
  return (
    <Card className="gap-1 px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn('text-xl font-semibold tabular-nums', tone)}>{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {to ? (
        <Link to={to.href} className="w-fit rounded text-xs font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          {to.text}
        </Link>
      ) : null}
    </Card>
  )
}

export function StatSkeletons({ count, className }: { count: number; className: string }) {
  return (
    <div className={className} role="status" aria-label="Cargando indicadores">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  )
}

/** Tarjeta con título, descripción opcional y acción a la derecha. */
export function Panel({ title, description, action, children, className }: { title: string; description?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
        {action ? <div className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">{action}</div> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">{children}</CardContent>
    </Card>
  )
}

export function PanelSkeleton({ height = 'h-48' }: { height?: string }) {
  return <Skeleton className={cn('w-full', height)} role="status" aria-label="Cargando" />
}

export function PanelEmpty({ children }: { children: string }) {
  return <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{children}</p>
}

export function PanelError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-lg bg-destructive-subtle px-4 py-3 text-sm text-destructive">
      <p className="flex items-center gap-2 font-medium">
        <AlertCircleIcon className="size-4" aria-hidden="true" />
        No pudimos cargar estos datos
      </p>
      <p>{errorMessage(error)}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  )
}
