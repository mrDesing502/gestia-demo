import type {
  CategoryRow,
  CustomerRow,
  MembershipRow,
  OrganizationRow,
  ProductRow,
  ProfileRow,
  PromotionRow,
  Role,
  SupplierRow,
  Tables,
  VariantRow,
  WarehouseRow,
} from './schema'
import { insertAudited } from './rules/audit'
import type { Actor } from './rules/context'
import { recordStockMovementIn, setStockMinLevelIn } from './rules/inventory'
import { createPurchaseOrderIn, cancelPurchaseOrderIn, recordPurchasePaymentIn } from './rules/purchases'
import { cancelSaleIn, createSaleWithItemsIn, recordSalePaymentIn } from './rules/sales'
import type { SaleLineInput } from './rules/sales'
import { startOfDay } from './rules/time'
import { getClock, newId, now, round2, setClock } from './util'

/** Días de historia que se siembran. */
export const SEED_DAYS = 60
const TZ = 'America/Guatemala'
const HOUR = 3_600_000
const DAY = 86_400_000

type Db = Tables

// --- Datos del negocio ficticio ------------------------------------------------------------------------------

const CATEGORIES = [
  'Granos y cereales',
  'Aceites y condimentos',
  'Lácteos y huevos',
  'Bebidas',
  'Snacks y dulces',
  'Limpieza del hogar',
  'Cuidado personal',
  'Servicios',
] as const

const BRANDS = ['Andina Gold', 'Sol del Valle', 'Cordillera', 'Casa Verde', 'Puro Campo', 'Brisa Fresca'] as const

type V = [name: string, cost: number, price: number]
type P = { name: string; cat: number; brand: number; service?: boolean; variants: V[] }

const PRODUCTS: P[] = [
  { name: 'Arroz blanco', cat: 0, brand: 0, variants: [['Bolsa 1 lb', 2.1, 3.25], ['Bolsa 5 lb', 9.8, 14.5], ['Quintal 100 lb', 180, 235]] },
  { name: 'Frijol negro', cat: 0, brand: 4, variants: [['Bolsa 1 lb', 4.5, 6.5], ['Bolsa 5 lb', 21, 29.5]] },
  { name: 'Azúcar blanca', cat: 0, brand: 1, variants: [['Bolsa 2 lb', 6.8, 9.5], ['Bolsa 5 lb', 16.5, 22.5]] },
  { name: 'Harina de trigo', cat: 0, brand: 0, variants: [['Bolsa 2 lb', 5.5, 8]] },
  { name: 'Avena en hojuelas', cat: 0, brand: 1, variants: [['400 g', 4.2, 6.25], ['1 kg', 9.5, 13.5]] },
  { name: 'Lentejas', cat: 0, brand: 4, variants: [['Bolsa 1 lb', 3.9, 5.75]] },
  { name: 'Aceite vegetal', cat: 1, brand: 2, variants: [['Botella 900 ml', 14.5, 19.75], ['Garrafa 3.6 L', 52, 67]] },
  { name: 'Sal refinada', cat: 1, brand: 2, variants: [['Bolsa 1 kg', 2.2, 3.5]] },
  { name: 'Salsa de tomate', cat: 1, brand: 3, variants: [['Bolsa 400 g', 5.6, 8.25]] },
  { name: 'Mayonesa', cat: 1, brand: 3, variants: [['Frasco 400 g', 9.2, 12.75]] },
  { name: 'Caldo de pollo', cat: 1, brand: 3, variants: [['Cubos x12', 6.5, 9.5]] },
  { name: 'Leche entera', cat: 2, brand: 1, variants: [['Caja 1 L', 8.2, 10.9], ['Paquete x12', 92, 118]] },
  { name: 'Queso fresco', cat: 2, brand: 4, variants: [['Libra', 18, 25]] },
  { name: 'Huevos', cat: 2, brand: 4, variants: [['Cartón x30', 36, 46]] },
  { name: 'Mantequilla', cat: 2, brand: 1, variants: [['Barra 250 g', 11.5, 15.5]] },
  { name: 'Agua pura', cat: 3, brand: 5, variants: [['Garrafón 20 L', 14, 22], ['Botella 600 ml x24', 31, 42]] },
  { name: 'Jugo de naranja', cat: 3, brand: 1, variants: [['Caja 1 L', 7.5, 10.5]] },
  { name: 'Gaseosa cola', cat: 3, brand: 2, variants: [['Botella 2.5 L', 11.5, 15.75]] },
  { name: 'Café molido', cat: 3, brand: 0, variants: [['Bolsa 400 g', 28, 38]] },
  { name: 'Galletas de vainilla', cat: 4, brand: 3, variants: [['Paquete', 3.1, 4.75], ['Caja x24', 66, 89]] },
  { name: 'Papas fritas', cat: 4, brand: 2, variants: [['Bolsa 150 g', 6.2, 9]] },
  { name: 'Chocolate en barra', cat: 4, brand: 0, variants: [['Barra 100 g', 4.1, 6.25]] },
  { name: 'Cacahuates', cat: 4, brand: 4, variants: [['Bolsa 200 g', 5.4, 7.75]] },
  { name: 'Detergente en polvo', cat: 5, brand: 5, variants: [['Bolsa 1 kg', 13.5, 18.75], ['Bolsa 5 kg', 58, 76]] },
  { name: 'Cloro', cat: 5, brand: 5, variants: [['Galón', 9.8, 14.25]] },
  { name: 'Jabón de barra', cat: 5, brand: 5, variants: [['Pack x3', 7.2, 10.5]] },
  { name: 'Desinfectante', cat: 5, brand: 5, variants: [['Botella 900 ml', 11.5, 16.25]] },
  { name: 'Papel higiénico', cat: 5, brand: 3, variants: [['Pack x12', 30, 41]] },
  { name: 'Shampoo', cat: 6, brand: 5, variants: [['Botella 400 ml', 17.5, 24.5]] },
  { name: 'Jabón de baño', cat: 6, brand: 5, variants: [['Pack x4', 10.5, 15]] },
  { name: 'Pasta dental', cat: 6, brand: 3, variants: [['Tubo 100 ml', 8.5, 12.5]] },
  { name: 'Desodorante roll-on', cat: 6, brand: 3, variants: [['50 ml', 12.8, 18.5]] },
  { name: 'Flete a domicilio', cat: 7, brand: 0, service: true, variants: [['Zona metropolitana', 15, 35]] },
  { name: 'Entrega express', cat: 7, brand: 0, service: true, variants: [['Mismo día', 20, 45]] },
]

const DEPARTMENTS = ['Guatemala', 'Sacatepéquez', 'Quetzaltenango', 'Escuintla', 'Chimaltenango', 'Alta Verapaz', 'Huehuetenango', 'Petén']

// [nombre, tipo, nit, departamento]
const CUSTOMERS: Array<[string, 'retail' | 'wholesale', string, number]> = [
  ['Abarrotes Don Chepe', 'wholesale', '4125683-1', 0],
  ['Supermercado El Ahorro', 'wholesale', '2874105-6', 0],
  ['Restaurante Sabor Chapín', 'wholesale', '5560231-9', 1],
  ['Hotel Los Volcanes', 'wholesale', '3341872-4', 1],
  ['Panadería San José', 'wholesale', '1987456-2', 4],
  ['Comedor Doña Marta', 'wholesale', '6203319-7', 3],
  ['Minimarket Las Palmas', 'wholesale', '7450926-0', 3],
  ['Colegio Nuevo Horizonte', 'wholesale', '8812047-5', 2],
  ['Cafetería Antigua', 'wholesale', '2236590-3', 1],
  ['Distribuidora Los Álamos', 'wholesale', '9034718-8', 2],
  ['Tienda La Esperanza', 'wholesale', '3768412-K', 5],
  ['Cantina El Quetzal', 'wholesale', '1450283-6', 6],
  ['Tienda Mi Pueblo', 'retail', 'CF', 4],
  ['Tiendita Santa Lucía', 'retail', 'CF', 3],
  ['Carlos Méndez', 'retail', 'CF', 0],
  ['María López', 'retail', 'CF', 0],
  ['José Hernández', 'retail', '5127730-1', 7],
  ['Ana Girón', 'retail', 'CF', 1],
  ['Sofía Ramírez', 'retail', 'CF', 2],
  ['Pedro Estrada', 'retail', '6094412-3', 5],
]

// [nombre, contacto, nit]
const SUPPLIERS: Array<[string, string, string]> = [
  ['Molinos del Altiplano, S.A.', 'Rodrigo Alvarado', '1203948-5'],
  ['Lácteos Volcán', 'Elena Barrios', '2938475-1'],
  ['Aceites y Condimentos Cordillera', 'Mauricio Soto', '3847562-9'],
  ['Bebidas Lago Atitlán', 'Karla Yac', '4756381-2'],
  ['Importadora Casa Verde', 'Fernando Paz', '5664290-7'],
  ['Distribuciones Brisa Fresca', 'Gabriela Cano', '6572819-4'],
]

const NOTE_TEXTS: Array<[string, string]> = [
  ['call', 'Llamó para confirmar el pedido de la semana.'],
  ['whatsapp', 'Pidió lista de precios actualizada por WhatsApp.'],
  ['visit', 'Visita de seguimiento: quiere ampliar el pedido de granos.'],
  ['note', 'Prefiere entregas por la mañana.'],
  ['complaint', 'Reclamó una caja de leche con empaque dañado; se repuso.'],
  ['call', 'Acordamos crédito a 15 días para el próximo pedido.'],
  ['whatsapp', 'Confirmó dirección de entrega nueva.'],
  ['note', 'Cliente puntual en sus pagos.'],
]

// --- Generador pseudoaleatorio con semilla fija --------------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// --- Construcción --------------------------------------------------------------------------------------------

function emptyDb(): Db {
  return {
    organizations: [],
    profiles: [],
    memberships: [],
    invitations: [],
    audit_log: [],
    categories: [],
    brands: [],
    products: [],
    product_variants: [],
    warehouses: [],
    stock_levels: [],
    stock_movements: [],
    customers: [],
    customer_notes: [],
    suppliers: [],
    promotions: [],
    sales: [],
    sale_items: [],
    purchase_orders: [],
    purchase_order_items: [],
    financial_movements: [],
    sale_counters: [],
    purchase_counters: [],
  }
}

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * Siembra el negocio «Distribuidora Andina»: catálogo, clientes, proveedores y 60 días de historia. La historia se
 * genera ejecutando las mismas reglas que la app (compras, ventas, cobros, anulaciones), con un reloj que avanza,
 * así que existencias, saldos, numeración y finanzas salen coherentes por construcción. Las fechas son relativas a
 * «hoy». Usa un generador con semilla fija: mismos datos cada vez (salvo los ids y las fechas).
 */
export function buildSeed(at?: Date): Db {
  const realNow = at ?? now()
  const nowMs = realNow.getTime()
  const rand = mulberry32(20261207)
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1))
  const chance = (p: number) => rand() < p

  // Reloj controlado durante la siembra; al terminar se restablece el que había.
  let clockMs = nowMs
  const previousClock = getClock()
  setClock(() => new Date(clockMs))
  try {
    return generate()
  } finally {
    setClock(previousClock)
  }

  function dayStartMs(daysAgo: number): number {
    return startOfDay(new Date(nowMs - daysAgo * DAY), TZ).getTime()
  }
  /** Instante dentro de un día de actividad (8:00–18:00 hora local; hoy, antes de la hora actual). */
  function timeOn(daysAgo: number): number {
    if (daysAgo === 0) {
      const start = dayStartMs(0)
      return Math.floor(start + rand() * Math.max(nowMs - 60_000 - start, 1))
    }
    return dayStartMs(daysAgo) + 8 * HOUR + Math.floor(rand() * 10 * HOUR)
  }

  function generate(): Db {
    const db = emptyDb()
    const createdAt = new Date(dayStartMs(SEED_DAYS + 1) + 9 * HOUR).toISOString()

    // Negocio, miembros y roles
    const org: OrganizationRow = {
      id: newId(),
      name: 'Distribuidora Andina',
      slug: 'distribuidora-andina',
      business_type: 'Distribuidora mayorista',
      currency: 'GTQ',
      timezone: TZ,
      logo_path: null,
      modules: { catalogo: true, inventario: true, ventas: true, crm: true, proveedores: true, finanzas: true, promociones: true, dashboard: true },
      created_at: createdAt,
      updated_at: createdAt,
    }
    db.organizations.push(org)

    const people: Array<[Role, string]> = [
      ['owner', 'Marcela Ortiz'],
      ['admin', 'Andrés Pineda'],
      ['staff', 'Lucía Castillo'],
    ]
    const actors = {} as Record<Role, Actor>
    for (const [role, fullName] of people) {
      const profile: ProfileRow = { id: newId(), full_name: fullName, avatar: null, created_at: createdAt, updated_at: createdAt }
      const membership: MembershipRow = { id: newId(), user_id: profile.id, organization_id: org.id, role, created_at: createdAt }
      db.profiles.push(profile)
      db.memberships.push(membership)
      actors[role] = { userId: profile.id, role, orgId: org.id }
    }
    const owner = actors.owner
    const admin = actors.admin

    // Bodegas
    const warehouses: WarehouseRow[] = [
      { id: newId(), organization_id: org.id, name: 'Bodega central', code: 'BC', address: '12 calle 5-40, zona 12, Ciudad de Guatemala', is_default: true, is_active: true, created_at: createdAt, updated_at: createdAt },
      { id: newId(), organization_id: org.id, name: 'Bodega zona 4', code: 'Z4', address: '4 avenida 10-22, zona 4, Ciudad de Guatemala', is_default: false, is_active: true, created_at: createdAt, updated_at: createdAt },
    ]
    db.warehouses.push(...warehouses)
    const [central, zona4] = warehouses

    // Categorías y marcas
    const categories: CategoryRow[] = CATEGORIES.map((name) => ({
      id: newId(),
      organization_id: org.id,
      parent_id: null,
      name,
      slug: slugify(name),
      description: null,
      is_active: true,
      created_at: createdAt,
      updated_at: createdAt,
    }))
    db.categories.push(...categories)
    const brands = BRANDS.map((name) => ({ id: newId(), organization_id: org.id, name, slug: slugify(name), is_active: true, created_at: createdAt, updated_at: createdAt }))
    db.brands.push(...brands)

    // Productos y variantes
    const usedSkus = new Set<string>()
    for (const p of PRODUCTS) {
      const product: ProductRow = {
        id: newId(),
        organization_id: org.id,
        category_id: categories[p.cat].id,
        brand_id: brands[p.brand].id,
        item_type: p.service ? 'service' : 'product',
        name: p.name,
        slug: slugify(p.name),
        description: null,
        image_url: null,
        custom_fields: {},
        is_active: true,
        created_at: createdAt,
        updated_at: createdAt,
      }
      db.products.push(product)
      const code = slugify(p.name).replace(/-/g, '').slice(0, 3).toUpperCase()
      p.variants.forEach(([vName, cost, price], i) => {
        let sku = `${code}-${i + 1}`
        for (let n = 2; usedSkus.has(sku); n++) sku = `${code}${n}-${i + 1}`
        usedSkus.add(sku)
        const variant: VariantRow = {
          id: newId(),
          organization_id: org.id,
          product_id: product.id,
          name: p.variants.length === 1 && !p.service ? vName : vName,
          sku,
          barcode: null,
          options: {},
          cost,
          price,
          wholesale_price: round2(price * 0.9),
          image_url: null,
          is_active: true,
          created_at: createdAt,
          updated_at: createdAt,
        }
        db.product_variants.push(variant)
      })
    }

    // Clientes
    CUSTOMERS.forEach(([name, type, nit, dep], i) => {
      const c: CustomerRow = {
        id: newId(),
        organization_id: org.id,
        customer_type: type,
        name,
        nit,
        phone: `${pick(['4', '5'])}${between(100, 999)}-${between(1000, 9999)}`,
        email: type === 'wholesale' ? `${slugify(name).slice(0, 18)}@example.com` : null,
        address: `${between(1, 20)} avenida ${between(1, 15)}-${between(10, 90)}, zona ${between(1, 18)}`,
        department: DEPARTMENTS[dep],
        is_active: i !== 19,
        created_by: owner.userId,
        created_at: createdAt,
        updated_at: createdAt,
      }
      db.customers.push(c)
    })

    // Proveedores
    SUPPLIERS.forEach(([name, contact, nit]) => {
      const s: SupplierRow = {
        id: newId(),
        organization_id: org.id,
        name,
        nit,
        contact_name: contact,
        phone: `2${between(100, 999)}-${between(1000, 9999)}`,
        email: `ventas@${slugify(name).slice(0, 16)}.example.com`,
        address: `Km ${between(8, 35)} carretera ${pick(['a El Salvador', 'Interamericana', 'al Pacífico'])}`,
        notes: null,
        is_active: true,
        created_by: owner.userId,
        created_at: createdAt,
        updated_at: createdAt,
      }
      db.suppliers.push(s)
    })

    // Promociones
    const promo = (p: Partial<PromotionRow> & Pick<PromotionRow, 'name' | 'discount_type' | 'discount_value'>): void => {
      db.promotions.push({
        id: newId(),
        organization_id: org.id,
        code: null,
        description: null,
        target_segment: 'all',
        min_purchase_amount: 0,
        max_uses: null,
        uses_count: 0,
        starts_at: createdAt,
        ends_at: null,
        is_active: true,
        created_by: owner.userId,
        created_at: createdAt,
        updated_at: createdAt,
        ...p,
      })
    }
    promo({ name: 'Mayoreo 5%', code: 'MAYOREO5', description: '5% extra en compras al por mayor.', discount_type: 'percentage', discount_value: 5, target_segment: 'wholesale', min_purchase_amount: 1000 })
    promo({ name: 'Q50 en compras grandes', code: 'Q50', description: 'Q50 de descuento desde Q600.', discount_type: 'fixed', discount_value: 50, min_purchase_amount: 600 })
    promo({
      name: 'Fin de año -10%',
      code: 'FINDEANO',
      description: '10% en toda la tienda hasta fin de año.',
      discount_type: 'percentage',
      discount_value: 10,
      min_purchase_amount: 300,
      max_uses: 40,
      starts_at: new Date(dayStartMs(15)).toISOString(),
      ends_at: new Date(dayStartMs(-20)).toISOString(),
    })
    promo({
      name: 'Liquidación de bebidas',
      code: 'BEBIDAS8',
      discount_type: 'percentage',
      discount_value: 8,
      starts_at: new Date(dayStartMs(50)).toISOString(),
      ends_at: new Date(dayStartMs(30)).toISOString(),
    })
    promo({ name: 'Bienvenida 15%', code: 'BIENVENIDA', discount_type: 'percentage', discount_value: 15, is_active: false })

    // --- Historia -----------------------------------------------------------------------------------------------

    type Ev = { t: number; run: () => void }
    const queue: Ev[] = []
    const schedule = (t: number, run: () => void) => queue.push({ t: Math.min(t, nowMs - 1000), run })

    const productVariants = () => db.product_variants.filter((v) => db.products.find((p) => p.id === v.product_id)?.item_type === 'product')
    const stockOf = (wh: WarehouseRow, variantId: string) => db.stock_levels.find((l) => l.warehouse_id === wh.id && l.variant_id === variantId)?.quantity ?? 0
    const supplierIds = db.suppliers.map((s) => s.id)

    const payMethods = ['cash', 'cash', 'transfer', 'transfer', 'card', 'credit'] as const

    // Compras iniciales (días 60 a 57): dejan stock en la bodega central para todos los productos.
    const stockVariants = productVariants()
    const batches = 8
    for (let b = 0; b < batches; b++) {
      const variants = stockVariants.filter((_, i) => i % batches === b)
      const daysAgo = SEED_DAYS - Math.floor(b / 2)
      schedule(dayStartMs(daysAgo) + (9 + (b % 2) * 3) * HOUR, () => {
        const method = b % 3 === 0 ? 'credit' : pick(['cash', 'transfer'] as const)
        createPurchaseOrderIn(db, owner, {
          orgId: org.id,
          supplierId: supplierIds[b % supplierIds.length],
          warehouseId: central.id,
          items: variants.map((v) => ({ variant_id: v.id, quantity: v.cost > 40 ? between(25, 70) : between(120, 360), unit_cost: v.cost })),
          status: 'received',
          paymentMethod: method,
          paymentStatus: method === 'credit' ? 'pending' : 'paid',
          updateCost: true,
          notes: b === 0 ? 'Inventario inicial del negocio.' : null,
        })
      })
    }

    // Reposiciones (cada ~7 días): las variantes con menos stock, a veces repartidas en la bodega zona 4.
    for (let k = 0; k < 7; k++) {
      const daysAgo = 48 - k * 7
      schedule(timeOn(daysAgo), () => {
        const lowest = [...stockVariants].sort((a, b) => stockOf(central, a.id) - stockOf(central, b.id)).slice(0, between(6, 9))
        const method = pick(payMethods)
        createPurchaseOrderIn(db, admin, {
          orgId: org.id,
          supplierId: pick(supplierIds),
          warehouseId: central.id,
          items: lowest.map((v) => ({ variant_id: v.id, quantity: v.cost > 40 ? between(20, 50) : between(100, 260), unit_cost: v.cost })),
          status: 'received',
          paymentMethod: method,
          paymentStatus: method === 'credit' ? 'pending' : 'paid',
          updateCost: chance(0.3),
        })
      })
    }

    // Traslados a la bodega zona 4 y ajustes manuales de inventario.
    for (const daysAgo of [52, 38, 20]) {
      schedule(timeOn(daysAgo), () => {
        for (const v of stockVariants.filter((_, i) => i % 4 === daysAgo % 4).slice(0, 8)) {
          recordStockMovementIn(db, owner, {
            orgId: org.id,
            warehouseId: central.id,
            variantId: v.id,
            movementType: 'transfer',
            targetWarehouseId: zona4.id,
            quantity: Math.min(between(15, 60), Math.floor(stockOf(central, v.id) / 3)) || 1,
            reason: 'Traslado para abastecer zona 4',
          })
        }
      })
    }
    schedule(timeOn(33), () => {
      const v = stockVariants[5]
      recordStockMovementIn(db, admin, { orgId: org.id, warehouseId: central.id, variantId: v.id, movementType: 'out', quantity: 4, reason: 'Merma por empaque dañado' })
    })
    schedule(timeOn(18), () => {
      const v = stockVariants[12]
      recordStockMovementIn(db, admin, { orgId: org.id, warehouseId: central.id, variantId: v.id, movementType: 'in', quantity: 6, reason: 'Ajuste por conteo físico' })
    })

    // Ventas: de 0 a 2 por día durante 60 días.
    const wholesaleCustomers = () => db.customers.filter((c) => c.is_active && c.customer_type === 'wholesale')
    const anyCustomers = () => db.customers.filter((c) => c.is_active)
    const serviceVariants = () => db.product_variants.filter((v) => db.products.find((p) => p.id === v.product_id)?.item_type === 'service')

    function tariff(v: VariantRow, c: CustomerRow) {
      return c.customer_type === 'wholesale' ? v.wholesale_price : v.price
    }

    /** Arma una venta posible con el stock actual; null si no hay nada que vender. */
    function planSale(wh: WarehouseRow) {
      let customer = chance(0.6) ? pick(wholesaleCustomers()) : pick(anyCustomers())
      const lineCount = between(1, 4)
      const chosen = new Map<string, number>()
      for (let i = 0; i < lineCount; i++) {
        const v = pick(stockVariants)
        const avail = stockOf(wh, v.id) - (chosen.get(v.id) ?? 0)
        if (avail < 2) continue
        const want = customer.customer_type === 'wholesale' ? between(4, 36) : between(1, 6)
        chosen.set(v.id, (chosen.get(v.id) ?? 0) + Math.max(1, Math.min(want, Math.floor(avail / 2))))
      }
      if (chance(0.12)) {
        const s = pick(serviceVariants())
        chosen.set(s.id, 1)
      }
      if (chosen.size === 0) return null

      const total = (c: CustomerRow) =>
        round2([...chosen].reduce((acc, [id, q]) => acc + round2(q * tariff(db.product_variants.find((v) => v.id === id) as VariantRow, c)), 0))
      // Las ventas de más de Q2,500 piden un cliente con NIT.
      for (let attempt = 0; attempt < 6 && total(customer) > 2400 && customer.nit.toUpperCase() === 'CF'; attempt++) customer = pick(wholesaleCustomers())
      while (total(customer) > 2400 && customer.nit.toUpperCase() === 'CF') {
        for (const [id, q] of chosen) chosen.set(id, Math.max(1, Math.floor(q / 2)))
      }
      return { customer, lines: [...chosen].map(([variant_id, quantity]): SaleLineInput => ({ variant_id, quantity })), base: total(customer) }
    }

    /** Promoción aplicable a la venta en este instante, o null. */
    function pickPromotion(customer: CustomerRow, base: number): string | null {
      if (!chance(0.25)) return null
      const t = clockMs
      const ok = db.promotions.filter(
        (p) =>
          p.is_active &&
          new Date(p.starts_at).getTime() <= t &&
          (p.ends_at === null || new Date(p.ends_at).getTime() > t) &&
          (p.target_segment === 'all' || p.target_segment === customer.customer_type) &&
          base >= p.min_purchase_amount &&
          (p.max_uses === null || p.uses_count < p.max_uses) &&
          (p.discount_type === 'percentage' || p.discount_value <= base) &&
          (base - (p.discount_type === 'percentage' ? round2((base * p.discount_value) / 100) : p.discount_value) <= 2400 || customer.nit.toUpperCase() !== 'CF'),
      )
      return ok.length ? pick(ok).id : null
    }

    function sellOnce(actor: Actor, status: 'draft' | 'confirmed'): void {
      const wh = chance(0.18) ? zona4 : central
      const plan = planSale(wh) ?? planSale(central)
      if (!plan) return
      const method = pick(payMethods)
      const promotionId = status === 'confirmed' ? pickPromotion(plan.customer, plan.base) : null
      const warehouseId = stockOfAll(plan.lines, wh) ? wh.id : central.id
      const res = createSaleWithItemsIn(db, actor, {
        orgId: org.id,
        customerId: plan.customer.id,
        warehouseId,
        items: plan.lines,
        status,
        paymentMethod: method,
        paymentStatus: method === 'credit' ? 'pending' : 'paid',
        promotionId,
        notes: chance(0.08) ? 'Entregar en horario de la mañana.' : null,
      })
      if (status !== 'confirmed') return

      const sale = db.sales.find((s) => s.id === res.sale_id)
      if (!sale) return
      if (method === 'credit') {
        // Parte de los créditos recibe un abono inicial y los demás se cobran más adelante.
        const t0 = clockMs
        if (chance(0.35)) {
          schedule(t0 + between(1, 5) * HOUR, () => payPartial(sale.id))
        }
        if (chance(0.7)) {
          const t1 = t0 + between(3, 24) * DAY
          if (t1 < nowMs - 2 * HOUR) schedule(t1, () => payRest(sale.id))
        }
      } else if (chance(0.09)) {
        const t1 = clockMs + between(1, 3) * DAY
        if (t1 < nowMs - 2 * HOUR) schedule(t1, () => cancelOne(sale.id))
      }
    }

    function stockOfAll(lines: SaleLineInput[], wh: WarehouseRow): boolean {
      return lines.every((l) => {
        const v = db.product_variants.find((x) => x.id === l.variant_id)
        const p = v ? db.products.find((x) => x.id === v.product_id) : undefined
        return p?.item_type === 'service' || stockOf(wh, l.variant_id) >= Number(l.quantity)
      })
    }

    function payPartial(saleId: string): void {
      const sale = db.sales.find((s) => s.id === saleId)
      if (!sale || sale.status !== 'confirmed' || sale.payment_status !== 'pending' || sale.total < 2) return
      recordSalePaymentIn(db, admin, { saleId, amount: round2(Math.floor((sale.total * between(30, 60)) / 100)) || 1, paymentMethod: pick(['cash', 'transfer'] as const) })
    }

    function payRest(saleId: string): void {
      const sale = db.sales.find((s) => s.id === saleId)
      if (!sale || sale.status !== 'confirmed' || sale.payment_status === 'paid') return
      recordSalePaymentIn(db, admin, { saleId, amount: round2(sale.total - sale.paid_amount), paymentMethod: pick(['transfer', 'transfer', 'cash'] as const), notes: null })
    }

    function cancelOne(saleId: string): void {
      const sale = db.sales.find((s) => s.id === saleId)
      if (!sale || sale.status !== 'confirmed') return
      cancelSaleIn(db, owner, saleId, 'Pedido cancelado por el cliente')
    }

    for (let d = SEED_DAYS - 3; d >= 0; d--) {
      const n = d === 0 ? between(2, 3) : pick([0, 1, 1, 1, 2, 2])
      for (let i = 0; i < n; i++) schedule(timeOn(d), () => sellOnce(chance(0.6) ? owner : admin, 'confirmed'))
    }

    // Pagos a proveedores de las compras a crédito.
    for (const daysAgo of [44, 34, 22, 12]) {
      schedule(timeOn(daysAgo), () => {
        const open = db.purchase_orders.find((p) => p.status === 'received' && p.payment_status !== 'paid')
        if (!open) return
        const pending = round2(open.total - open.paid_amount)
        recordPurchasePaymentIn(db, owner, { poId: open.id, amount: chance(0.5) ? pending : round2(Math.floor(pending / 2)) || pending, paymentMethod: 'transfer' })
      })
    }

    // Una compra anulada y un borrador de compra.
    schedule(timeOn(25), () => {
      const v = stockVariants[2]
      const created = createPurchaseOrderIn(db, owner, {
        orgId: org.id,
        supplierId: supplierIds[1],
        warehouseId: central.id,
        items: [{ variant_id: v.id, quantity: 30, unit_cost: v.cost }],
        status: 'received',
        paymentMethod: 'cash',
        updateCost: false,
      })
      clockMs += 2 * HOUR
      cancelPurchaseOrderIn(db, owner, created.purchase_order_id, 'Pedido duplicado por error')
    })

    // Gastos manuales de operación.
    const manual: Array<[number, string, number, string, 'cash' | 'transfer']> = [
      [58, 'alquiler', 4500, 'Alquiler de la bodega central', 'transfer'],
      [56, 'servicios', 640.5, 'Electricidad y agua', 'transfer'],
      [45, 'sueldos', 8200, 'Planilla de la quincena', 'transfer'],
      [36, 'combustible', 780, 'Combustible de reparto', 'cash'],
      [28, 'alquiler', 4500, 'Alquiler de la bodega central', 'transfer'],
      [26, 'servicios', 612.25, 'Electricidad y agua', 'transfer'],
      [15, 'sueldos', 8200, 'Planilla de la quincena', 'transfer'],
      [9, 'combustible', 820, 'Combustible de reparto', 'cash'],
      [4, 'mantenimiento', 350, 'Mantenimiento del montacargas', 'cash'],
    ]
    for (const [daysAgo, category, amount, description, method] of manual) {
      schedule(timeOn(daysAgo), () => {
        const t = new Date(clockMs).toISOString()
        insertAudited(db, owner, 'financial_movements', {
          id: newId(),
          organization_id: org.id,
          movement_type: 'expense',
          category,
          amount,
          payment_method: method,
          description,
          reference_type: 'manual',
          reference_id: null,
          movement_date: t,
          created_by: owner.userId,
          created_at: t,
          updated_at: t,
        })
      })
    }
    schedule(timeOn(21), () => {
      const t = new Date(clockMs).toISOString()
      insertAudited(db, owner, 'financial_movements', {
        id: newId(),
        organization_id: org.id,
        movement_type: 'income',
        category: 'otros_ingresos',
        amount: 950,
        payment_method: 'cash',
        description: 'Venta de tarimas usadas',
        reference_type: 'manual',
        reference_id: null,
        movement_date: t,
        created_by: owner.userId,
        created_at: t,
        updated_at: t,
      })
    })

    // Notas de clientes.
    for (let i = 0; i < 12; i++) {
      schedule(timeOn(between(0, SEED_DAYS - 5)), () => {
        const [type, text] = NOTE_TEXTS[i % NOTE_TEXTS.length]
        const t = new Date(clockMs).toISOString()
        const who = pick([owner, admin, actors.staff])
        insertAudited(db, who, 'customer_notes', {
          id: newId(),
          organization_id: org.id,
          customer_id: pick(wholesaleCustomers()).id,
          interaction_type: type,
          note: text,
          created_by: who.userId,
          created_at: t,
          updated_at: t,
        })
      })
    }

    // Ejecutar en orden cronológico (los eventos pueden programar otros más adelante).
    while (queue.length > 0) {
      queue.sort((a, b) => a.t - b.t)
      const ev = queue.shift() as Ev
      clockMs = ev.t
      ev.run()
    }

    // Borradores de hoy: dos ventas y una compra.
    clockMs = nowMs - 20 * 60_000
    sellOnce(owner, 'draft')
    clockMs += 5 * 60_000
    sellOnce(admin, 'draft')
    clockMs += 4 * 60_000
    const draftVariants = stockVariants.slice(8, 11)
    createPurchaseOrderIn(db, admin, {
      orgId: org.id,
      supplierId: supplierIds[3],
      warehouseId: central.id,
      items: draftVariants.map((v) => ({ variant_id: v.id, quantity: 80, unit_cost: v.cost })),
      status: 'draft',
      paymentMethod: 'credit',
      paymentStatus: 'pending',
      notes: 'Pedido pendiente de confirmar con el proveedor.',
    })

    // Stock mínimo: la mayoría con margen y unas pocas variantes ya por debajo (alimentan «stock bajo»).
    clockMs = nowMs - 60_000
    const byQty = [...stockVariants].sort((a, b) => stockOf(central, a.id) - stockOf(central, b.id))
    byQty.forEach((v, i) => {
      const qty = stockOf(central, v.id)
      const minStock = i < 4 ? Math.ceil(qty * 1.3) + 2 : i < 22 ? Math.max(5, Math.floor(qty * 0.2)) : 0
      if (minStock > 0) setStockMinLevelIn(db, owner, { orgId: org.id, warehouseId: central.id, variantId: v.id, minStock })
    })

    return db
  }
}
