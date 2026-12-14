import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { PendingButton } from '@/components/pending-button'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { TextareaField } from '@/features/catalog/form-fields'
import { inventoryError } from './errors'
import { useInventoryMutations } from './inventory-queries'
import { warehouseSchema, type WarehouseValues } from './schemas'
import type { Warehouse } from './types'

type Props = { orgId: string; warehouse: Warehouse | null; currentDefaultId: string | null; onClose: () => void }

function WarehouseForm({ orgId, warehouse, currentDefaultId, onClose }: Props) {
  const { saveWarehouse } = useInventoryMutations(orgId)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<WarehouseValues>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      name: warehouse?.name ?? '',
      code: warehouse?.code ?? '',
      address: warehouse?.address ?? '',
      // La primera bodega del negocio nace como principal.
      makeDefault: warehouse ? false : currentDefaultId === null,
    },
  })
  const { errors, isSubmitting } = form.formState
  // Una bodega inactiva no puede ser la principal; la principal ya lo es.
  const canPromote = !warehouse || (warehouse.is_active && !warehouse.is_default)

  async function onSubmit(v: WarehouseValues) {
    setServerError(null)
    try {
      await saveWarehouse.mutateAsync({
        id: warehouse?.id,
        warehouse: { name: v.name, code: v.code || null, address: v.address || null },
        makeDefault: v.makeDefault && canPromote,
        currentDefaultId,
      })
      toast.success(warehouse ? 'Bodega guardada.' : 'Bodega creada.')
      onClose()
    } catch (e) {
      setServerError(inventoryError(e))
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <TextField id="w-name" label="Nombre" placeholder="Ej. Bodega Mixco" error={errors.name?.message} {...form.register('name')} />
        <TextField id="w-code" label="Código (opcional)" placeholder="BM-01" className="font-mono" error={errors.code?.message} {...form.register('code')} />
        <TextareaField id="w-address" label="Dirección (opcional)" rows={2} error={errors.address?.message} {...form.register('address')} />
        {canPromote ? (
          <Controller
            control={form.control}
            name="makeDefault"
            render={({ field }) => (
              <div className="flex items-start gap-2">
                <Switch id="w-default" checked={field.value} onCheckedChange={field.onChange} />
                <label htmlFor="w-default" className="text-sm">
                  <span className="font-medium">Hacerla principal</span>
                  <span className="block text-xs text-muted-foreground">Se usa por defecto en ventas y compras. Solo hay una.</span>
                </label>
              </div>
            )}
          />
        ) : null}
        <FormAlert message={serverError} />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <PendingButton type="submit" pending={isSubmitting} pendingText="Guardando…">
            {warehouse ? 'Guardar' : 'Crear bodega'}
          </PendingButton>
        </DialogFooter>
      </FieldGroup>
    </form>
  )
}

export function WarehouseDialog(props: Props) {
  return (
    <Dialog open onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.warehouse ? 'Editar bodega' : 'Nueva bodega'}</DialogTitle>
          <DialogDescription>Una bodega con existencias no se borra: se desactiva.</DialogDescription>
        </DialogHeader>
        <WarehouseForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
