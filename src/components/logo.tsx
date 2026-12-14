import { cn } from '@/lib/utils'

export function Logo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-md bg-sidebar-primary font-heading text-sm font-semibold text-sidebar-primary-foreground"
      >
        G
      </span>
      <span className={cn('font-heading text-base font-semibold', onDark && 'text-sidebar-accent-foreground')}>
        Gestia
      </span>
    </div>
  )
}
