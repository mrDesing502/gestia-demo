import { useEffect } from 'react'
import { toast } from 'sonner'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { takeLoadNotice, useDemoSession } from '@/demo'
import { DemoBar } from '@/features/demo/demo-bar'
import EntrarPage from '@/features/demo/entrar-page'
import { RequireManager, RequireModule } from '@/features/business/guards'
import AuditPage from '@/features/audit/audit-page'
import BrandsPage from '@/features/catalog/brands-page'
import CatalogLayout from '@/features/catalog/catalog-layout'
import CategoriesPage from '@/features/catalog/categories-page'
import ProductPage from '@/features/catalog/product-page'
import ProductsPage from '@/features/catalog/products-page'
import CustomerPage from '@/features/customers/customer-page'
import CustomersEmpty from '@/features/customers/customers-empty'
import CustomersLayout from '@/features/customers/customers-layout'
import FinancePage from '@/features/finance/finance-page'
import DispatchPage from '@/features/dispatch/dispatch-page'
import InventoryLayout from '@/features/inventory/inventory-layout'
import MovementsPage from '@/features/inventory/movements-page'
import StockPage from '@/features/inventory/stock-page'
import WarehousesPage from '@/features/inventory/warehouses-page'
import PromotionsPage from '@/features/promotions/promotions-page'
import NewPurchasePage from '@/features/purchases/new-purchase-page'
import PurchaseDetailPage from '@/features/purchases/purchase-detail-page'
import PurchasesListPage from '@/features/purchases/purchases-list-page'
import NewSalePage from '@/features/sales/new-sale-page'
import SuppliersEmpty from '@/features/suppliers/suppliers-empty'
import SuppliersLayout from '@/features/suppliers/suppliers-layout'
import SupplierPage from '@/features/suppliers/supplier-page'
import SettingsPage from '@/features/settings/settings-page'
import ReceiptPage from '@/features/sales/receipt-page'
import SaleDetailPage from '@/features/sales/sale-detail-page'
import SalesListPage from '@/features/sales/sales-list-page'
import DashboardPage from '@/features/dashboard/dashboard-page'
import { AppShell } from '@/features/shell/app-shell'

const NOTICES = {
  corrupt: 'Los datos guardados estaban dañados: se restablecieron los datos de demo.',
  version: 'La demo se actualizó: se restablecieron los datos de ejemplo.',
} as const

export default function App() {
  const { role } = useDemoSession()
  const { pathname } = useLocation()

  useEffect(() => {
    const notice = takeLoadNotice()
    if (notice) toast.info(NOTICES[notice])
  }, [])

  return (
    <>
      <DemoBar />
      <div className="pt-10">{!role && pathname !== '/entrar' ? <Navigate to="/entrar" replace /> : <AppRoutes />}</div>
    </>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/entrar" element={<EntrarPage />} />
      <Route element={<RequireModule module="ventas" />}>
        <Route element={<RequireManager to="/despacho" />}>
          <Route path="/ventas/:id/recibo" element={<ReceiptPage />} />
        </Route>
      </Route>
      <Route element={<AppShell />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/catalogo" element={<CatalogLayout />}>
          <Route index element={<ProductsPage />} />
          <Route path="categorias" element={<CategoriesPage />} />
          <Route path="marcas" element={<BrandsPage />} />
        </Route>
        <Route path="/catalogo/nuevo" element={<ProductPage mode="new" />} />
        <Route path="/catalogo/:id" element={<ProductPage mode="edit" />} />
        <Route element={<RequireModule module="ventas" />}>
          <Route element={<RequireManager to="/despacho" />}>
            <Route path="/ventas" element={<SalesListPage />} />
            <Route path="/ventas/nueva" element={<NewSalePage />} />
            <Route path="/ventas/:id" element={<SaleDetailPage />} />
          </Route>
          <Route path="/despacho" element={<DispatchPage />} />
        </Route>
        <Route element={<RequireModule module="crm" />}>
          <Route path="/clientes" element={<CustomersLayout />}>
            <Route index element={<CustomersEmpty />} />
            <Route path=":id" element={<CustomerPage />} />
          </Route>
        </Route>
        <Route element={<RequireModule module="proveedores" />}>
          <Route path="/proveedores" element={<SuppliersLayout />}>
            <Route index element={<SuppliersEmpty />} />
            <Route path=":id" element={<SupplierPage />} />
          </Route>
        </Route>
        <Route element={<RequireModule module="proveedores" />}>
          <Route element={<RequireManager />}>
            <Route path="/compras" element={<PurchasesListPage />} />
            <Route path="/compras/nueva" element={<NewPurchasePage />} />
            <Route path="/compras/:id" element={<PurchaseDetailPage />} />
          </Route>
        </Route>
        <Route element={<RequireModule module="promociones" />}>
          <Route path="/promociones" element={<PromotionsPage />} />
        </Route>
        <Route element={<RequireModule module="inventario" />}>
          <Route path="/inventario" element={<InventoryLayout />}>
            <Route index element={<StockPage />} />
            <Route path="movimientos" element={<MovementsPage />} />
            <Route path="bodegas" element={<WarehousesPage />} />
          </Route>
        </Route>
        <Route element={<RequireManager />}>
          <Route element={<RequireModule module="finanzas" />}>
            <Route path="/finanzas" element={<FinancePage />} />
          </Route>
          <Route path="/ajustes" element={<SettingsPage />} />
          <Route path="/auditoria" element={<AuditPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
