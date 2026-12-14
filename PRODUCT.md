# Product
<!-- impeccable:product-schema 1 -->

## Platform
web

Se usa más en computadora; el celular es secundario por ahora. Apps de escritorio (Tauri) y móvil (Capacitor) llegan en la Fase 7 como envoltorios de la misma web.

## Users
- **Dueños y administradores** de un negocio: venden, compran, controlan inventario y finanzas, invitan al equipo.
- **Staff** (bodega, despacho, ventas): registra movimientos y despacha pedidos. No ve montos, finanzas ni el dashboard financiero.

Primeros negocios confirmados:
- **Bioaqua.la**: distribuidora de productos de belleza (marca Bioaqua) que vende al mayoreo.
- **EvoMarket**: e-commerce que también trabaja con productos Bioaqua.

## Product Purpose
Gestionar un negocio completo desde un solo lugar: catálogo, inventario por bodega, ventas con cobros, despacho, clientes (CRM), proveedores y compras, finanzas y dashboards. Éxito: el dueño sabe qué tiene, qué vendió, qué le deben y qué debe despachar, sin hojas de cálculo.

## Positioning
Multinegocio: una misma cuenta maneja varias organizaciones (p. ej. la distribuidora y el e-commerce) con módulos activables y permisos por rol aplicados en las reglas del negocio, no solo en la interfaz. La demo muestra un solo negocio ficticio.

## Operating Context
- Guatemala: moneda GTQ (`Q 1,234.50`), zona America/Guatemala, español con tuteo.
- Venta al mayoreo (pedidos grandes, muchas líneas, precios por volumen) y venta en línea.
- Flujo de venta: borrador → confirmar → cobros (parciales) → despacho; anulación con registro.
- Recibo imprimible sin IVA.

## Capabilities and Constraints
- Esta es una demo sin servidor: los datos son ficticios y viven en el navegador (`localStorage`), con reglas de negocio escritas en TypeScript (`src/demo`).
- Imágenes de producto por URL https (Google Drive).
- Se puede restablecer a los datos de ejemplo en cualquier momento.
- Sin decidir: color de marca definitivo (se usa el índigo del sistema de diseño hasta que exista), logo.

## Brand Commitments
- Nombre: Gestia. Sin logo ni color de marca todavía; índigo provisional aceptado por el usuario.
- Referencia indicada por el usuario para el CRM: **Zap** (CRM grande en Latinoamérica). Solo referencia de flujo; no copiar su marca ni su apariencia.

## Evidence on Hand
No hay capturas, testimonios, métricas ni logos reales. No inventarlos; los bocetos usan datos de ejemplo marcados como tales.

## Product Principles
1. La computadora manda: densidad y teclado primero; el celular debe funcionar, no lucirse.
2. El mayoreo es el caso difícil: pedidos de muchas líneas deben capturarse rápido y sin errores.
3. Cada rol ve solo lo que le toca; ocultar en la UI y garantizar en la base de datos.
4. Un número de dinero siempre dice de dónde sale y en qué estado está (borrador, confirmado, cobrado).
5. Varios negocios, una sola cabeza: cambiar de negocio debe ser obvio y nunca mezclar datos.
