import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, TriangleAlertIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SelectField, TextareaField } from '@/features/catalog/form-fields'
import type { Warehouse } from '@/features/inventory/types'
import { isPaymentMethod } from '@/features/sales/types'
import type { Supplier } from '@/features/suppliers/types'
import { formatGTQ } from '@/lib/format'
import { buildSaveInput, draftKey, linesFromDraft, valuesFromDraft } from './draft-state'
import { purchaseError } from './errors'
import { lineProblem, purchaseTotal } from './line-checks'
import { ProductSearch } from './product-search'
import { PurchaseLines } from './purchase-lines'
import { usePurchaseMutations } from './purchase-queries'
import { PurchaseSummary, type PurchaseTotals } from './purchase-summary'
import { parseQuantity, purchaseHeaderSchema, type PurchaseHeaderValues } from './schemas'
import { SupplierPicker } from './supplier-picker'
import type { PurchaseLine, PurchaseVariant, SavedPurchase } from './types'

type Props = { orgId: string; warehouses: Warehouse[]; initialSupplier: Supplier | null; initialDraft: SavedPurchase | null }

export function NewPurchaseForm({ orgId, warehouses, initialSupplier, initialDraft }: Props) {
  const navigate = useNavigate()
  const [, setParams] = useSearchParams()
  const { saveDraft, receive } = usePurchaseMutations(orgId)
  const productInput = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const defaultWarehouse = (warehouses.find((w) => w.is_default && w.is_active) ?? warehouses.find((w) => w.is_active))?.id ?? ''
  const [supplier, setSupplier] = useState<Supplier | null>(initialSupplier)
  const [lines, setLines] = useState<PurchaseLine[]>(() => linesFromDraft(initialDraft))
  const [saved, setSaved] = useState<SavedPurchase | null>(initialDraft)
  const [serverError, setServerError] = useState<string | null>(null)
  const [action, setAction] = useState<'save' | 'receive' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [initial] = useState(() => valuesFromDraft(initialDraft, initialSupplier?.id ?? '', defaultWarehouse))
  const [savedKey, setSavedKey] = useState<string | null>(() => (initialDraft ? draftKey(initial, initialDraft.order.supplier_id, linesFromDraft(initialDraft)) : null))

  const form = useForm<PurchaseHeaderValues>({ resolver: zodResolver(purchaseHeaderSchema), defaultValues: initial })
  const { errors } = form.formState
  const values = useWatch({ control: form.control }) as PurchaseHeaderValues

  const total = purchaseTotal(lines)
  const key = draftKey({ ...initial, ...values }, supplier?.id ?? null, lines)
  const dirty = key !== savedKey
  const problems = lines.map(lineProblem).filter((p): p is string => p !== null)
  const paidNumber = Number(values.paidAmount)
  const paidError =
    values.paymentStatus === 'partial' && /^\d+(\.\d+)?$/.test((values.paidAmount ?? '').trim()) && lines.length > 0 && problems.length === 0 && (paidNumber <= 0 || paidNumber >= total)
      ? `El pago parcial debe ser mayor a 0 y menor al total (${formatGTQ(total)}).`
      : undefined
  const canSend = supplier !== null && lines.length > 0 && problems.length === 0 && !paidError

  // Atajos: F2 enfoca el buscador de productos; Ctrl/⌘ + Enter recibe.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'F2') {
        e.preventDefault()
        productInput.current?.focus()
      } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        formRef.current?.requestSubmit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function addLine(variant: PurchaseVariant) {
    setLines((prev) => {
      const at = prev.findIndex((l) => l.variant.id === variant.id)
      if (at === -1) return [...prev, { variant, qty: '1', cost: String(variant.cost) }]
      return prev.map((l, i) => (i === at ? { ...l, qty: String((parseQuantity(l.qty) ?? 0) + 1) } : l))
    })
    productInput.current?.focus()
  }

  function pickSupplier(s: Supplier | null) {
    setSupplier(s)
    form.setValue('supplierId', s?.id ?? '', { shouldValidate: Boolean(s) })
  }

  function changeMethod(method: string) {
    if (!isPaymentMethod(method)) return
    const was = form.getValues('paymentMethod')
    form.setValue('paymentMethod', method)
    if (method === 'credit') form.setValue('paymentStatus', 'pending')
    else if (was === 'credit' && form.getValues('paymentStatus') === 'pending') form.setValue('paymentStatus', 'paid')
  }

  /** Guarda si hay cambios; devuelve el borrador guardado. */
  async function persist(v: PurchaseHeaderValues): Promise<SavedPurchase | null> {
    if (!supplier) return null
    if (saved && !dirty) return saved
    const nextKey = draftKey(v, supplier.id, lines)
    const draft = await saveDraft.mutateAsync(buildSaveInput(saved, v, supplier.id, lines))
    setSaved(draft)
    setSavedKey(nextKey)
    if (!saved) setParams({ borrador: draft.order.id }, { replace: true })
    return draft
  }

  async function onSave(v: PurchaseHeaderValues) {
    setServerError(null)
    if (lines.length === 0) return setServerError('Agrega al menos un producto antes de guardar.')
    if (problems.length > 0) return setServerError('Corrige las líneas marcadas antes de guardar.')
    if (paidError) return setServerError(paidError)
    setAction('save')
    try {
      const draft = await persist(v)
      if (draft) toast.success(`Borrador ${draft.order.po_number} guardado.`)
    } catch (e) {
      setServerError(purchaseError(e))
    } finally {
      setAction(null)
    }
  }

  /** Enviar el formulario (botón o ⌘↵) abre la confirmación; recibir de verdad ocurre al aceptarla. */
  function onAskReceive() {
    setServerError(null)
    if (!canSend) return setServerError(lines.length === 0 ? 'Agrega al menos un producto para recibir.' : (paidError ?? 'Corrige las líneas marcadas antes de recibir.'))
    setConfirming(true)
  }

  async function onReceive() {
    setConfirming(false)
    setServerError(null)
    setAction('receive')
    try {
      const v = form.getValues()
      const draft = await persist(v)
      if (!draft) return
      const res = await receive.mutateAsync({ poId: draft.order.id, updateCost: v.updateCost })
      toast.success(`Compra ${res.po_number} recibida.`)
      // El detalle de compra (`/compras/:id`) llega en una tarea siguiente; hasta entonces es un marcador.
      navigate(`/compras/${res.purchase_order_id}`, { replace: true })
    } catch (e) {
      setServerError(purchaseError(e))
    } finally {
      setAction(null)
    }
  }

  const totals: PurchaseTotals = {
    lineCount: lines.length,
    units: lines.reduce((sum, l) => sum + (parseQuantity(l.qty) ?? 0), 0),
    total,
  }

  if (!warehouses.some((w) => w.is_active)) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">Nueva compra</h1>
        <Alert>
          <TriangleAlertIcon aria-hidden="true" />
          <AlertDescription>Para comprar necesitas al menos una bodega activa. Créala en Inventario → Bodegas.</AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="self-start">
          <Link to="/inventario/bodegas">Ir a bodegas</Link>
        </Button>
      </section>
    )
  }

  const warehouseName = warehouses.find((w) => w.id === values.warehouseId)?.name ?? 'la bodega'

  return (
    <form ref={formRef} onSubmit={form.handleSubmit(onAskReceive)} noValidate className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm">
            <Link to={supplier ? `/proveedores/${supplier.id}` : '/compras'} aria-label="Volver">
              <ArrowLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">Nueva compra</h1>
          <Badge variant="secondary">{saved ? `Borrador ${saved.order.po_number}` : 'Borrador'}</Badge>
        </div>
        <p className="text-xs text-muted-foreground" role="status">
          {dirty ? (saved ? 'Hay cambios sin guardar' : 'Aún no se guarda') : 'Guardado'}
        </p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <SupplierPicker orgId={orgId} supplier={supplier} onChange={pickSupplier} error={errors.supplierId?.message} />
            <Controller
              control={form.control}
              name="warehouseId"
              render={({ field }) => (
                <SelectField
                  id="p-wh"
                  label="Bodega"
                  value={field.value}
                  onChange={field.onChange}
                  options={warehouses.map((w) => ({ value: w.id, label: w.is_default ? `${w.name} (principal)` : w.name }))}
                  error={errors.warehouseId?.message}
                />
              )}
            />
          </div>
          <ProductSearch orgId={orgId} onAdd={addLine} inputRef={productInput} />
          <PurchaseLines
            lines={lines}
            onChange={(id, patch) => setLines((prev) => prev.map((l) => (l.variant.id === id ? { ...l, ...patch } : l)))}
            onRemove={(id) => setLines((prev) => prev.filter((l) => l.variant.id !== id))}
          />
          {problems.length > 0 ? (
            <Alert variant="destructive" role="alert">
              <TriangleAlertIcon aria-hidden="true" />
              <AlertDescription>
                <ul className="flex flex-col gap-1">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : null}
          <TextareaField id="p-notes" label="Notas (opcional)" rows={2} error={errors.notes?.message} {...form.register('notes')} />
          <FormAlert message={serverError} />
        </div>
        <PurchaseSummary
          control={form.control}
          errors={errors}
          totals={totals}
          paymentMethod={values.paymentMethod ?? 'transfer'}
          paymentStatus={values.paymentStatus ?? 'paid'}
          paidError={paidError}
          saving={action === 'save'}
          receiving={action === 'receive'}
          canReceive={canSend}
          onSave={() => void form.handleSubmit(onSave)()}
          onMethodChange={changeMethod}
        />
      </div>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Recibir esta compra?</AlertDialogTitle>
            <AlertDialogDescription>
              Se suman {totals.lineCount} {totals.lineCount === 1 ? 'línea' : 'líneas'} a las existencias de {warehouseName} y se registra el pago de {formatGTQ(total)}. Después ya no se puede
              editar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir editando</AlertDialogCancel>
            <AlertDialogAction onClick={() => void onReceive()}>Recibir compra</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
