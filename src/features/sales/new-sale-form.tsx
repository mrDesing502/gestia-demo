import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, TriangleAlertIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FormAlert } from '@/components/form-alert'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SelectField, TextareaField } from '@/features/catalog/form-fields'
import type { Customer } from '@/features/customers/types'
import type { Warehouse } from '@/features/inventory/types'
import { CustomerPicker } from './customer-picker'
import { buildSaveInput, draftKey, linesFromDraft, tierOf, valuesFromDraft } from './draft-state'
import { saleError } from './errors'
import { lineProblem } from './line-checks'
import { ProductSearch } from './product-search'
import { SaleLines } from './sale-lines'
import { SaleSummary, type SaleTotals } from './sale-summary'
import { parseQuantity, saleHeaderSchema, type SaleHeaderValues } from './schemas'
import { useAvailableQuery, usePromotionsQuery, useSaleMutations } from './sales-queries'
import { isPaymentMethod, tariffOf, type SaleLine, type SaleVariant, type SavedDraft } from './types'

type Props = { orgId: string; warehouses: Warehouse[]; initialCustomer: Customer | null; initialDraft: SavedDraft | null }

export function NewSaleForm({ orgId, warehouses, initialCustomer, initialDraft }: Props) {
  const navigate = useNavigate()
  const [, setParams] = useSearchParams()
  const { saveDraft, confirm } = useSaleMutations(orgId)
  const promotions = usePromotionsQuery(orgId)
  const productInput = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const defaultWarehouse = (warehouses.find((w) => w.is_default && w.is_active) ?? warehouses.find((w) => w.is_active))?.id ?? ''
  const [customer, setCustomer] = useState<Customer | null>(initialCustomer)
  const [lines, setLines] = useState<SaleLine[]>(() => linesFromDraft(initialDraft))
  const [saved, setSaved] = useState<SavedDraft | null>(initialDraft)
  const [serverError, setServerError] = useState<string | null>(null)
  const [action, setAction] = useState<'save' | 'confirm' | null>(null)
  const [initial] = useState(() => valuesFromDraft(initialDraft, initialCustomer?.id ?? '', defaultWarehouse))
  const [savedKey, setSavedKey] = useState<string | null>(() => (initialDraft ? draftKey(initial, initialDraft.sale.customer_id, linesFromDraft(initialDraft)) : null))

  const form = useForm<SaleHeaderValues>({ resolver: zodResolver(saleHeaderSchema), defaultValues: initial })
  const { errors } = form.formState
  const values = useWatch({ control: form.control }) as SaleHeaderValues
  const tier = tierOf(customer)
  const warehouse = warehouses.find((w) => w.id === values.warehouseId)
  const warehouseName = warehouse?.name ?? 'la bodega'
  const stock = useAvailableQuery(orgId, values.warehouseId ?? '', lines.map((l) => l.variant.id)).data

  const key = draftKey({ ...initial, ...values }, customer?.id ?? null, lines)
  const dirty = key !== savedKey
  const problems = lines.map((l) => lineProblem(l, stock, warehouseName)).filter((p): p is string => p !== null)
  const canConfirm = customer !== null && lines.length > 0 && problems.length === 0

  // Atajos: F2 enfoca el buscador de productos; Ctrl/⌘ + Enter confirma.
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

  function addLine(variant: SaleVariant) {
    setLines((prev) => {
      const at = prev.findIndex((l) => l.variant.id === variant.id)
      if (at === -1) return [...prev, { variant, qty: '1' }]
      return prev.map((l, i) => (i === at ? { ...l, qty: String((parseQuantity(l.qty) ?? 0) + 1) } : l))
    })
    productInput.current?.focus()
  }

  function pickCustomer(c: Customer | null) {
    setCustomer(c)
    form.setValue('customerId', c?.id ?? '', { shouldValidate: Boolean(c) })
  }

  function changeMethod(method: string) {
    if (!isPaymentMethod(method)) return
    const was = form.getValues('paymentMethod')
    form.setValue('paymentMethod', method)
    if (method === 'credit') form.setValue('paymentStatus', 'pending')
    else if (was === 'credit' && form.getValues('paymentStatus') === 'pending') form.setValue('paymentStatus', 'paid')
  }

  /** Guarda si hay cambios; devuelve el borrador guardado. */
  async function persist(v: SaleHeaderValues): Promise<SavedDraft | null> {
    if (!customer) return null
    if (saved && !dirty) return saved
    const nextKey = draftKey(v, customer.id, lines)
    const draft = await saveDraft.mutateAsync(buildSaveInput(saved?.sale.id ?? null, saved, v, customer, lines))
    setSaved(draft)
    setSavedKey(nextKey)
    if (!saved) setParams({ borrador: draft.sale.id }, { replace: true })
    return draft
  }

  async function onSave(v: SaleHeaderValues) {
    setServerError(null)
    if (lines.length === 0) return setServerError('Agrega al menos un producto antes de guardar.')
    if (lines.some((l) => parseQuantity(l.qty) === null)) return setServerError('Revisa las cantidades: deben ser mayores a 0, con hasta 3 decimales.')
    setAction('save')
    try {
      const draft = await persist(v)
      if (draft) toast.success(`Borrador ${draft.sale.sale_number} guardado.`)
    } catch (e) {
      setServerError(saleError(e))
    } finally {
      setAction(null)
    }
  }

  async function onConfirm(v: SaleHeaderValues) {
    setServerError(null)
    if (!canConfirm) return setServerError(lines.length === 0 ? 'Agrega al menos un producto para confirmar.' : 'Corrige las líneas marcadas antes de confirmar.')
    setAction('confirm')
    try {
      const draft = await persist(v)
      if (!draft) return
      const res = await confirm.mutateAsync(draft.sale.id)
      toast.success(`Venta ${res.sale_number} confirmada.`)
      for (const a of res.low_stock_alerts ?? []) {
        toast.warning(`${a.product_name} quedó en ${a.new_quantity}, bajo su mínimo de ${a.min_stock}.`)
      }
      navigate(`/ventas/${res.sale_id}`, { replace: true })
    } catch (e) {
      setServerError(saleError(e))
    } finally {
      setAction(null)
    }
  }

  const estimate = lines.reduce((sum, l) => sum + Math.round((parseQuantity(l.qty) ?? 0) * tariffOf(l.variant, tier) * 100) / 100, 0)
  const sale = saved && !dirty ? saved.sale : null
  const totals: SaleTotals = {
    lineCount: lines.length,
    units: lines.reduce((sum, l) => sum + (parseQuantity(l.qty) ?? 0), 0),
    subtotal: sale ? Number(sale.subtotal) : estimate,
    promotion: sale ? Number(sale.promotion_discount) : values.promotionId ? null : 0,
    total: sale ? Number(sale.total) : values.promotionId ? null : estimate,
    estimated: !sale && lines.length > 0,
  }

  if (!warehouses.some((w) => w.is_active)) {
    return (
      <section className="flex flex-col gap-4">
        <h1 className="text-xl font-semibold">Nueva venta</h1>
        <Alert>
          <TriangleAlertIcon aria-hidden="true" />
          <AlertDescription>Para vender necesitas al menos una bodega activa. Créala en Inventario → Bodegas.</AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="self-start">
          <Link to="/inventario/bodegas">Ir a bodegas</Link>
        </Button>
      </section>
    )
  }

  return (
    <form ref={formRef} onSubmit={form.handleSubmit(onConfirm)} noValidate className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" size="icon-sm">
            <Link to={customer ? `/clientes/${customer.id}` : '/ventas'} aria-label="Volver">
              <ArrowLeftIcon aria-hidden="true" />
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">Nueva venta</h1>
          <Badge variant="secondary">{saved ? `Borrador ${saved.sale.sale_number}` : 'Borrador'}</Badge>
        </div>
        <p className="text-xs text-muted-foreground" role="status">
          {dirty ? (saved ? 'Hay cambios sin guardar' : 'Aún no se guarda') : 'Guardado'}
        </p>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <CustomerPicker orgId={orgId} customer={customer} onChange={pickCustomer} error={errors.customerId?.message} />
            <Controller
              control={form.control}
              name="warehouseId"
              render={({ field }) => (
                <SelectField
                  id="s-wh"
                  label="Bodega"
                  value={field.value}
                  onChange={field.onChange}
                  options={warehouses.map((w) => ({ value: w.id, label: w.is_default ? `${w.name} (principal)` : w.name }))}
                  error={errors.warehouseId?.message}
                />
              )}
            />
          </div>
          <ProductSearch orgId={orgId} tier={tier} onAdd={addLine} inputRef={productInput} />
          <SaleLines
            lines={lines}
            tier={tier}
            stock={stock}
            warehouseName={warehouseName}
            onQty={(id, qty) => setLines((prev) => prev.map((l) => (l.variant.id === id ? { ...l, qty } : l)))}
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
          <TextareaField id="s-notes" label="Notas (opcional)" rows={2} error={errors.notes?.message} {...form.register('notes')} />
          <FormAlert message={serverError} />
        </div>
        <SaleSummary
          control={form.control}
          errors={errors}
          totals={totals}
          tier={tier}
          promotions={promotions.data ?? []}
          promotionId={values.promotionId ?? ''}
          paymentMethod={values.paymentMethod ?? 'cash'}
          paymentStatus={values.paymentStatus ?? 'paid'}
          saving={action === 'save'}
          confirming={action === 'confirm'}
          canConfirm={canConfirm}
          onSave={() => void form.handleSubmit(onSave)()}
          onMethodChange={changeMethod}
        />
      </div>
    </form>
  )
}
