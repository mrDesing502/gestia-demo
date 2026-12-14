import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { notAvailableInDemo } from '@/lib/demo-notice'

/** En la demo no se invita a nadie: el formulario se ve, pero avisa al intentar usarlo. */
export function InviteForm() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        notAvailableInDemo()
      }}
      className="flex flex-col gap-2"
      aria-label="Invitar a una persona"
    >
      <div className="flex flex-wrap gap-2">
        <Input aria-label="Correo de la persona" type="email" autoComplete="off" placeholder="correo@ejemplo.com" className="min-w-52 flex-1" />
        <Button type="submit" variant="outline">
          Invitar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Invitar personas no está disponible en la demo.</p>
    </form>
  )
}
