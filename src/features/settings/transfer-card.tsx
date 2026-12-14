import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { notAvailableInDemo } from '@/lib/demo-notice'

/** Solo el dueño. En la demo la transferencia no está disponible: el botón avisa. */
export function TransferCard() {
  return (
    <Card className="max-w-xl border-destructive/40">
      <CardHeader>
        <CardTitle className="text-base font-semibold text-destructive">Transferir propiedad</CardTitle>
        <CardDescription>Pasa el negocio a otra persona del equipo. Tú quedarías como admin.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="destructive" onClick={notAvailableInDemo}>
          Transferir…
        </Button>
        <p className="text-xs text-muted-foreground">No disponible en la demo.</p>
      </CardContent>
    </Card>
  )
}
