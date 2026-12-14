import type { ComponentProps, ReactNode } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type TextFieldProps = Omit<ComponentProps<typeof Input>, 'id'> & {
  id: string
  label: ReactNode
  description?: ReactNode
  error?: string
  labelAside?: ReactNode
}

/** Campo de formulario: etiqueta visible, ayuda y error enlazados con aria. */
export function TextField({ id, label, description, error, labelAside, className, ...props }: TextFieldProps) {
  const descId = description ? `${id}-desc` : undefined
  const errId = error ? `${id}-err` : undefined
  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAside}
      </div>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined}
        className={cn(className)}
        {...props}
      />
      {description ? <FieldDescription id={descId}>{description}</FieldDescription> : null}
      {error ? <FieldError id={errId}>{error}</FieldError> : null}
    </Field>
  )
}
