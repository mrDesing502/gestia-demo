import { ImageIcon } from 'lucide-react'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { normalizeImageUrl } from './slug'

export type Option = { value: string; label: string }

type SelectFieldProps = {
  id: string
  label: ReactNode
  value: string
  onChange: (value: string) => void
  options: Option[]
  disabled?: boolean
  error?: string
  description?: ReactNode
}

export function SelectField({ id, label, value, onChange, options, disabled, error, description }: SelectFieldProps) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, 'id'> & { id: string; label: ReactNode; description?: ReactNode; error?: string }

export function TextareaField({ id, label, description, error, ...props }: TextareaFieldProps) {
  const descId = description ? `${id}-desc` : undefined
  const errId = error ? `${id}-err` : undefined
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[descId, errId].filter(Boolean).join(' ') || undefined}
        {...props}
      />
      {description ? <FieldDescription id={descId}>{description}</FieldDescription> : null}
      {error ? <FieldError id={errId}>{error}</FieldError> : null}
    </Field>
  )
}

type ActiveSwitchProps = { id: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }

export function ActiveSwitch({ id, checked, onChange, disabled, label = 'Activo' }: ActiveSwitchProps) {
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
      <label htmlFor={id} className="text-sm font-medium">
        {checked ? label : `Inactivo`}
      </label>
    </div>
  )
}

/** Vista previa de una imagen por enlace https, con respaldo si el enlace falla. */
export function ImagePreview({ url, className, iconClassName }: { url: string; className?: string; iconClassName?: string }) {
  const src = normalizeImageUrl(url)
  const valid = /^https:\/\/\S+$/.test(src)
  return (
    <div className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground', className)}>
      {valid ? <PreviewImage key={src} src={src} iconClassName={iconClassName} /> : <ImageIcon className={iconClassName} aria-hidden="true" />}
    </div>
  )
}

function PreviewImage({ src, iconClassName }: { src: string; iconClassName?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <ImageIcon className={iconClassName} aria-label="No se pudo cargar la imagen" role="img" />
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
}
