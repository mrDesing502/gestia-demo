# Gestia — Demo

Demo pública de **Gestia**, una aplicación web de gestión de negocios que cubre catálogo, inventario, ventas, despacho, clientes, proveedores, compras, finanzas, promociones, dashboard, ajustes y auditoría. Funciona **solo en el navegador**: no hay servidor, cuentas ni peticiones de red, y trabaja con datos ficticios del negocio de ejemplo **«Distribuidora Andina»**.

**Ver la demo:** https://mrdesing502.github.io/gestia-demo/

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)

---

## Tecnologías utilizadas

Este proyecto fue desarrollado utilizando las siguientes tecnologías:

* **Lenguaje principal:** TypeScript (módulos ES)
* **Interfaz:** React 19 con React Router (`react-router-dom` 7)
* **Empaquetado y servidor de desarrollo:** Vite
* **Estilos y componentes:** Tailwind CSS 4, shadcn/ui (Radix UI), `lucide-react`, `sonner` y `cmdk`
* **Estado del servidor y caché de consultas:** TanStack Query
* **Formularios y validación:** React Hook Form y Zod
* **Gráficos:** Recharts
* **Persistencia:** `localStorage` del navegador, mediante una capa de datos local (`src/demo`)
* **Pruebas:** Vitest
* **Análisis estático:** oxlint
* **Control de versiones y despliegue:** Git, GitHub y GitHub Pages (GitHub Actions)

---

# Cómo montar el proyecto

## Requisitos previos

Antes de instalar y ejecutar el proyecto, asegúrate de tener instaladas las siguientes herramientas:

* [Git](https://git-scm.com/)
* [Node.js](https://nodejs.org/) en una versión reciente (se recomienda la LTS vigente)
* [Visual Studio Code](https://code.visualstudio.com/) (recomendado)

Puedes comprobar las versiones instaladas con los siguientes comandos:

```bash
git --version
node --version
npm --version
```

## 1. Clonar el repositorio

```bash
git clone https://github.com/mrDesing502/gestia-demo.git
```

## 2. Entrar a la carpeta del proyecto

```bash
cd gestia-demo
```

## 3. Instalar las dependencias

```bash
npm install
```

## 4. Configurar las variables de entorno

Este proyecto **no necesita ninguna variable de entorno** ni archivo `.env`: no usa credenciales, claves ni servicios externos.

## 5. Datos

No hay base de datos ni servidor. Al abrir la demo por primera vez se siembra el negocio «Distribuidora Andina» (catálogo, clientes, proveedores y unos 60 días de historial) y todo el estado se guarda en el `localStorage` del navegador bajo la clave `gestia-demo:v1`. Los cambios que hagas (ventas, compras, movimientos de stock) sobreviven a recargar la página.

Para restablecer los datos de ejemplo:

* Pulsa el botón de restablecer de la barra de demo que aparece fija en la parte superior, o
* Borra el `localStorage` del sitio desde las herramientas de desarrollo del navegador.

Si los datos guardados están dañados o pertenecen a una versión anterior del esquema, la demo se resiembra sola y lo avisa con un mensaje. El rol elegido se guarda aparte (clave `gestia-demo:session`) y no se borra al restablecer los datos.

## 6. Ejecutar el proyecto

Para iniciar el servidor de desarrollo:

```bash
npm run dev
```

Abre en el navegador la dirección que muestra la terminal. En la pantalla `/entrar` eliges el rol con el que quieres recorrer la demo (Dueño, Admin o Staff).

Para generar la versión de producción y previsualizarla:

```bash
npm run build
npm run preview
```

## Publicación

La demo se despliega en **GitHub Pages** mediante **GitHub Actions** cada vez que se hace push a la rama `main`. El flujo de trabajo está definido en `.github/workflows/deploy.yml`, compila el proyecto con `npm run build` y publica la carpeta `dist`. El resultado queda disponible en https://mrdesing502.github.io/gestia-demo/.

---

# Estructura del proyecto

```text
gestia-demo/
├── public/                  # Iconos, manifest y archivos estáticos
├── src/
│   ├── main.tsx             # Punto de entrada
│   ├── App.tsx              # Rutas y control de acceso por rol
│   ├── index.css            # Estilos globales y tema
│   ├── config/              # Roles, módulos y navegación
│   ├── components/          # Componentes compartidos y shadcn/ui (ui/)
│   ├── lib/                 # Utilidades: formato, errores, aviso de demo
│   ├── demo/                # Capa de datos local: almacén, semilla, consultas y reglas
│   │   ├── store.ts         # Estado en memoria persistido en localStorage
│   │   ├── seed.ts          # Datos ficticios de «Distribuidora Andina»
│   │   ├── schema.ts        # Tipos de las tablas
│   │   ├── session.ts       # Rol elegido
│   │   ├── query.ts         # Consultas con filtros, orden y paginación
│   │   ├── rules/           # Reglas de negocio y permisos
│   │   └── *.test.ts        # Pruebas con Vitest
│   └── features/            # Una carpeta por pantalla o módulo
│       ├── audit/  auth/  business/  catalog/  customers/  dashboard/
│       ├── demo/  dispatch/  finance/  inventory/  promotions/
│       └── purchases/  sales/  search/  settings/  shell/  suppliers/
├── docs/PLAN.md             # Plan de trabajo del proyecto
├── components.json          # Configuración de shadcn/ui
├── vite.config.ts           # Configuración de Vite
├── vitest.config.ts         # Configuración de Vitest
└── package.json
```

## Descripción de carpetas importantes

| Carpeta | Descripción |
|---|---|
| `src/demo/` | Capa de datos local: almacén persistido en `localStorage`, semilla del negocio de ejemplo, consultas, permisos y reglas de negocio. Sustituye a cualquier servidor. |
| `src/demo/rules/` | Reglas de ventas, compras, inventario, finanzas, promociones, dashboard, auditoría y la matriz de permisos por rol. |
| `src/features/` | Pantallas agrupadas por módulo: cada una con sus componentes, consultas (TanStack Query), esquemas de validación (Zod) y tipos. |
| `src/components/` | Componentes reutilizables (campos de formulario, insignias, buscador) y primitivas de shadcn/ui. |
| `src/config/` | Definición de roles, módulos activables y elementos del menú de navegación. |
| `src/lib/` | Funciones auxiliares de formato de moneda y fechas, manejo de errores y aviso de demo. |
| `public/` | Iconos de la aplicación y `manifest.webmanifest`. |

---

# Documentación del proyecto

## Descripción general

Gestia — Demo es una versión pública y autocontenida de Gestia, pensada para que cualquier persona pueda probar el producto sin registrarse ni instalar nada. Simula un negocio real, «Distribuidora Andina», con productos, clientes, proveedores y historial de operaciones, y permite operar sobre él con tres roles distintos. Todo ocurre en el navegador.

## Objetivo general

Ofrecer una demostración funcional y fiel de Gestia que permita recorrer la gestión completa de un negocio (de la venta al inventario, las compras y las finanzas) usando datos ficticios y sin infraestructura de servidor.

## Objetivos específicos

* Mostrar el flujo completo de un negocio: catálogo, existencias, venta, cobro, despacho, compra a proveedor y movimiento financiero.
* Aplicar las mismas reglas de negocio y permisos por rol que usa el producto real.
* Persistir los cambios en el navegador para que la demo sea explorable en varias visitas.
* Permitir restablecer los datos de ejemplo en cualquier momento.
* Mantener una base de código tipada, probada y lista para mantenerse.

## Funcionalidades

* **Dashboard:** indicadores del día, ventas por día, productos más vendidos, rentabilidad, flujo de caja y existencias bajas; la parte financiera solo es visible para Dueño y Admin.
* **Catálogo:** productos y servicios con variantes (SKU, costo, precio minorista y mayorista), categorías y marcas.
* **Inventario:** existencias por bodega, stock mínimo, movimientos de entrada, salida y traslado, y gestión de bodegas.
* **Ventas:** borradores y ventas confirmadas, tarifa minorista o mayorista, descuentos, promociones, cobros, anulación y recibo imprimible.
* **Despacho:** seguimiento de los pedidos pendientes de entrega.
* **Clientes:** ficha, tipo de cliente (minorista o mayorista), notas e historial.
* **Proveedores y compras:** órdenes de compra, recepción que suma inventario, abonos y anulación.
* **Finanzas:** ingresos y gastos (automáticos y manuales) con filtros y exportación.
* **Promociones:** descuentos porcentuales o fijos con control de uso.
* **Ajustes:** datos del negocio, módulos activos, miembros y traspaso de propiedad.
* **Auditoría:** registro de cambios con el detalle de lo modificado.
* **Búsqueda global**, tema claro y oscuro, y barra de demo con selector de rol y restablecimiento de datos.

## Usuarios del sistema

El rol se elige al entrar en `/entrar` y se puede cambiar desde la barra de demo.

| Tipo de usuario | Permisos |
|---|---|
| Dueño | Acceso total: gestiona todos los módulos, activa o apaga módulos, administra miembros, transfiere la propiedad del negocio y elimina borradores de ventas y compras. |
| Admin | Gestiona catálogo, inventario, ventas, compras, clientes, proveedores, finanzas, promociones, ajustes del negocio y auditoría. No puede cambiar los módulos activos, administrar miembros ni transferir la propiedad. |
| Staff | Solo lectura de catálogo, clientes, proveedores, inventario, promociones, despacho y dashboard operativo (sin montos). Puede crear notas de cliente. No ve ventas, compras, finanzas ni recibos. |

## Flujo principal

1. La persona entra en `/entrar` y elige un rol.
2. La demo carga los datos guardados en `localStorage` o siembra «Distribuidora Andina» si no hay nada.
3. Consulta el dashboard y el catálogo para ver el estado del negocio.
4. Crea una venta (borrador o confirmada) con cliente, bodega y productos; al confirmarla se descuenta el inventario y se registra el ingreso cobrado.
5. Registra una compra a un proveedor; al recibirla se suma el inventario y se registra el egreso.
6. Revisa inventario, finanzas y auditoría para ver el efecto de cada operación.
7. Restablece los datos desde la barra de demo cuando quiera volver al estado inicial.

## Arquitectura

* **Capa de presentación:** React con rutas de React Router. Cada módulo vive en `src/features/<módulo>` y accede a los datos mediante consultas y mutaciones de TanStack Query.
* **Capa de datos local (`src/demo`):** un almacén en memoria con tablas tipadas, persistido en `localStorage` en cada cambio. Expone lectura con filtros, orden y paginación, y operaciones de escritura que validan permisos y reglas antes de modificar el estado.
* **Reglas de negocio (`src/demo/rules`):** funciones puras sobre el estado que garantizan la coherencia (inventario, pagos, finanzas, promociones) y lanzan errores con mensajes en español.
* **Semilla (`src/demo/seed.ts`):** genera de forma determinista el negocio de ejemplo y su historial.
* **Control de acceso:** el rol elegido determina qué elementos del menú se ven y qué acciones se permiten; la matriz de permisos está en `src/demo/rules/permissions.ts`.
* **Módulos activables:** el dueño puede apagar módulos opcionales (ventas, inventario, clientes, compras, finanzas, promociones) y el menú se adapta.

### Rutas principales

| Ruta | Pantalla |
|---|---|
| `/entrar` | Elección de rol |
| `/` | Dashboard |
| `/catalogo`, `/catalogo/categorias`, `/catalogo/marcas`, `/catalogo/:id` | Catálogo |
| `/ventas`, `/ventas/nueva`, `/ventas/:id`, `/ventas/:id/recibo` | Ventas |
| `/despacho` | Despacho |
| `/clientes`, `/clientes/:id` | Clientes |
| `/inventario`, `/inventario/movimientos`, `/inventario/bodegas` | Inventario |
| `/proveedores`, `/proveedores/:id` | Proveedores |
| `/compras`, `/compras/nueva`, `/compras/:id` | Compras |
| `/finanzas` | Finanzas |
| `/promociones` | Promociones |
| `/auditoria` | Auditoría |
| `/ajustes` | Ajustes |

## Modelo de datos

Las tablas viven en `src/demo/schema.ts` y se guardan como arreglos de filas dentro del estado persistido. Las fechas son texto ISO; el dinero y las cantidades son números.

### Entidades principales

| Entidad | Campos relevantes |
|---|---|
| `organizations` | `name`, `slug`, `business_type`, `currency`, `timezone`, `modules` (módulos activos) |
| `memberships` | `user_id`, `organization_id`, `role` (`owner`, `admin`, `staff`) |
| `products` | `name`, `item_type` (`product` o `service`), `category_id`, `brand_id`, `is_active` |
| `variants` | `product_id`, `name`, `sku`, `barcode`, `cost`, `price`, `wholesale_price` |
| `warehouses` | `name`, `code`, `is_default`, `is_active` |
| `stock_levels` | `warehouse_id`, `variant_id`, `quantity`, `min_stock` |
| `stock_movements` | `movement_type` (`in`, `out`, `transfer`), `quantity`, `reason`, `reference_type` |
| `customers` | `customer_type` (`retail` o `wholesale`), datos de contacto, estado |
| `suppliers` | datos de contacto y estado |
| `promotions` | `discount_type` (`percentage` o `fixed`), vigencia y límites de uso |
| `sales` / `sale_items` | `status` (`draft`, `confirmed`, `cancelled`), `payment_method`, `payment_status` (`paid`, `pending`, `partial`), totales y líneas |
| `purchase_orders` / `purchase_items` | `status` (`draft`, `received`, `cancelled`), `payment_status`, totales y líneas |
| `financial_movements` | `movement_type` (`income`, `expense`), `payment_method`, `reference_type` (`sale`, `purchase_order`, `manual`) |
| `audit_logs` | `action` (`insert`, `update`, `delete`), `table_name`, `record_id`, `diff` |

También existen `profiles`, `invitations`, `categories`, `brands`, `customer_notes` y `counters` (numeración de documentos).

## Reglas de negocio

* Los permisos por rol se validan antes de cada escritura; un rol sin permiso recibe el mensaje «No tienes permiso para hacer esto.».
* Una venta o compra debe tener al menos una línea y como máximo 500.
* Solo Dueño y Admin pueden cambiar el precio de tarifa o aplicar descuentos en una línea; el descuento no puede superar el subtotal de la línea.
* Los importes no pueden ser negativos, admiten como máximo 2 decimales y deben ser menores a 10^10; las cantidades admiten hasta 3 decimales.
* Las notas admiten como máximo 2000 caracteres.
* Solo se editan o confirman ventas y compras en estado borrador.
* Al confirmar una venta se descuenta el inventario de los productos (los servicios no manejan existencias) y se registra un ingreso por lo cobrado; al anularla se repone exactamente lo descontado.
* Al recibir una compra se suma el inventario y se registra un egreso por lo pagado; al anularla se retira lo ingresado y se revierte lo pagado.
* El monto pagado debe ser coherente con el estado de pago y el total del documento.
* Las promociones se validan al vender y su uso solo se cuenta al confirmar.
* Los movimientos manuales de inventario no pueden usar las referencias reservadas de ventas y compras.
* Staff no ve montos, ventas, compras, finanzas ni recibos.

## Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `npm run build` | Comprueba los tipos con `tsc -b` y genera la versión de producción en `dist/`. |
| `npm run preview` | Sirve localmente la versión de producción generada. |
| `npm test` | Ejecuta toda la suite de pruebas con Vitest (`vitest run`). |
| `npm run lint` | Ejecuta el análisis estático con oxlint. |

## Pruebas

Las pruebas se escriben con **Vitest** y cubren la capa de datos local y las reglas de negocio (`src/demo/*.test.ts`): almacén, semilla, consultas, permisos, ventas, compras, inventario y dashboard. La suite actual tiene **79 pruebas en 8 archivos**.

```bash
npm test
```

## Convenciones de código

* TypeScript con tipos explícitos para las filas de datos.
* Importaciones con el alias `@/` para rutas dentro de `src/`.
* Una carpeta por módulo en `src/features/`, con sus consultas, esquemas Zod y tipos junto a los componentes.
* Las reglas de negocio viven en `src/demo/rules/` y no dentro de los componentes.
* Mensajes de error y textos de interfaz en español.
* Antes de abrir un PR deben pasar `npm run lint`, `npm test` y `npm run build`.

## Convención de commits

Los mensajes siguen el formato `<tipo>(<pantalla>): <explicación>`:

* `feat(<pantalla>): ...` para funcionalidades nuevas.
* `fix(<pantalla>): ...` para corrección de errores.

Ejemplos:

```text
feat(ventas): añadir recibo imprimible
fix(inventario): corregir el traslado entre bodegas
```

## Cómo contribuir

1. Crea un fork del repositorio.
2. Crea una nueva rama a partir de `dev`:

```bash
git checkout -b feat/nueva-funcionalidad
```

3. Realiza tus cambios siguiendo las convenciones de código y añade pruebas en `src/demo/` cuando toques reglas de negocio.
4. Verifica que todo pase en verde:

```bash
npm run lint
npm test
npm run build
```

5. Guarda y sube tus cambios:

```bash
git add .
git commit -m "feat(ventas): describir nueva funcionalidad"
git push origin feat/nueva-funcionalidad
```

6. Abre un Pull Request hacia la rama `dev`.

## Autor

* **Nombre:** José Guillermo Rodríguez Samcam
* **Proyecto:** Gestia — Demo
* **GitHub:** [https://github.com/joguisam-gt](https://github.com/joguisam-gt)

## Licencia

Este proyecto se distribuye bajo la licencia **AGPL-3.0**. Consulta el archivo [`LICENSE`](LICENSE) para más detalles.

---

## Lista de verificación antes de entregar

* [x] El nombre y la descripción del proyecto están completos.
* [x] Las tecnologías utilizadas están actualizadas.
* [x] Las instrucciones de instalación y ejecución funcionan.
* [x] La configuración de entorno y el almacenamiento local están documentados.
* [x] La estructura corresponde al proyecto real.
* [x] Las funcionalidades y reglas de negocio están descritas.
* [x] El modelo de datos está documentado.
* [x] Las pruebas se pueden ejecutar con `npm test`.
* [x] Los enlaces funcionan.
* [x] No se incluyeron contraseñas, tokens ni datos privados.
* [x] Los datos del autor están completos.
