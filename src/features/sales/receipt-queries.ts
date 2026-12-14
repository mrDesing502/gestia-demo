import { useQuery } from '@tanstack/react-query'
import { getSaleReceipt, run } from '@/demo'
import { receiptSchema, type Receipt } from './receipt-schema'

/** Recibo de una venta (sin IVA). Un borrador no tiene recibo: la regla lo rechaza. */
export function useReceiptQuery(orgId: string, saleId: string) {
  return useQuery({
    queryKey: ['sales', orgId, 'receipt', saleId],
    queryFn: (): Promise<Receipt> => run(() => receiptSchema.parse(getSaleReceipt(saleId))),
  })
}
