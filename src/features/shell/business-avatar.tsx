import { cn } from '@/lib/utils'

/** Inicial del negocio sobre un color estable (de la paleta de tokens). */
const TONES = ['bg-primary text-primary-foreground', 'bg-success text-success-foreground', 'bg-chart-4 text-primary-foreground', 'bg-chart-5 text-primary-foreground']

function toneFor(id: string): string {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TONES[h % TONES.length]
}

export function BusinessAvatar({ id, name, className }: { id: string; name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex size-6 shrink-0 items-center justify-center rounded-md font-heading text-xs font-semibold', toneFor(id), className)}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
