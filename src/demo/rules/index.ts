export { DemoError } from './errors'
export { PERMISSIONS, DENIED_MESSAGE, can, assertCan, isManager } from './permissions'
export type { Action } from './permissions'
export { logAudit } from './audit'
export { insertRow, updateRow, deleteRow, selectRows } from './crud'
export { recordStockMovement, setStockMinLevel } from './inventory'
export type { MovementResult, StockMovementInput, MovementType } from './inventory'
export {
  createSaleWithItems,
  updateSaleDraft,
  setSaleItems,
  setSalePromotion,
  confirmSale,
  recordSalePayment,
  cancelSale,
  getSaleReceipt,
  listDispatchOrders,
} from './sales'
export type { SaleResult, SaleLineInput, Receipt, DispatchOrderRow, PaymentResult } from './sales'
export {
  createPurchaseOrder,
  updatePurchaseDraft,
  setPurchaseItems,
  receivePurchaseOrder,
  recordPurchasePayment,
  cancelPurchaseOrder,
} from './purchases'
export type { PurchaseResult, PurchaseLineInput, PurchasePaymentResult } from './purchases'
export { getOperationalDashboard, getFinancialDashboard } from './dashboard'
export type { OperationalDashboard, FinancialDashboard } from './dashboard'
