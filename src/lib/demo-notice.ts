import { toast } from 'sonner'

/** Aviso para las acciones que la demo no incluye (invitar, quitar, transferir…). */
export function notAvailableInDemo(): void {
  toast.info('No disponible en la demo')
}
