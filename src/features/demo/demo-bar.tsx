import { useQueryClient } from '@tanstack/react-query'
import { RotateCcwIcon } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { isRole, ROLE_LABELS, type Role } from '@/config/roles'
import { reset, ROLES, useDemoSession } from '@/demo'

/** Barra fija con el aviso de demo, el selector de rol y el botón para restablecer los datos. */
export function DemoBar() {
  const { role, setRole } = useDemoSession()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)

  function refreshAndGoHome() {
    void queryClient.invalidateQueries()
    navigate('/', { replace: true })
  }

  function changeRole(next: Role) {
    if (next === role) return
    setRole(next)
    refreshAndGoHome()
  }

  function resetData() {
    reset()
    queryClient.clear()
    refreshAndGoHome()
    toast.success('Datos de demo restablecidos.')
  }

  return (
    <div
      role="region"
      aria-label="Modo demo"
      className="fixed inset-x-0 top-0 z-50 flex h-10 items-center gap-2 border-b border-border bg-warning-subtle px-3 text-xs text-foreground print:hidden"
    >
      <p className="min-w-0 flex-1 truncate">
        <span className="font-semibold">Modo demo</span>
        <span className="hidden sm:inline"> — datos ficticios guardados solo en este navegador</span>
        <span className="sm:hidden"> · datos ficticios</span>
      </p>
      {role ? (
        <Select value={role} onValueChange={(v) => isRole(v) && changeRole(v)}>
          <SelectTrigger aria-label="Rol de la demo" size="sm" className="h-7 w-28 bg-background text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABELS[r]}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : null}
      <Button type="button" variant="outline" size="sm" className="h-7 bg-background px-2 text-xs" onClick={() => setConfirmOpen(true)}>
        <RotateCcwIcon aria-hidden="true" className="size-3.5" />
        <span className="sr-only sm:not-sr-only">Restablecer datos de demo</span>
      </Button>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restablecer los datos de demo?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borra lo que hayas creado o cambiado y vuelve el negocio de ejemplo original. Tu rol se mantiene.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={resetData}>Restablecer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
