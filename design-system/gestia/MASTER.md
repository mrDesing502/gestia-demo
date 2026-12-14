# Gestia — Design System MASTER

Fuente de verdad de los **tokens** y reglas de UX. El porqué (marca, tono, principios) vive en [`/DESIGN.md`](../../DESIGN.md).
Si existe `design-system/gestia/pages/<pantalla>.md`, sus reglas tienen prioridad sobre este archivo.

Generado con `ui-ux-pro-max` (`search.py --design-system --persist`, estilo base **Data-Dense Dashboard**) y ajustado a mano:
se descartó el patrón de landing "Enterprise Gateway", la tipografía Fira Code para títulos y el acento ámbar como CTA.
Producto: gestión para negocios pequeños en Guatemala (GTQ, zona `America/Guatemala`). Estilo: **moderno, tranquilo y profesional** (tecnología sin ruido), tipo Linear/Stripe, índigo + teal sobre fondos azulados, sidebar azul noche, claro y oscuro, densidad media-alta.

---

## 1. Color

Todos los valores en `oklch`. Contrastes calculados sobre sRGB (WCAG 2.x): texto ≥ 4.5:1, componentes de UI ≥ 3:1.
`--border` es decorativo (separadores); el borde de campos usa `--input` (≥ 3:1).

### 1.1 Variables shadcn — claro (`:root`)

| Variable | oklch | Hex aprox. | Notas |
|---|---|---|---|
| `--background` | `oklch(0.976 0.007 269)` | `#F5F7FC` | Fondo de página (azulado) |
| `--foreground` | `oklch(0.208 0.04 266)` | `#0F172A` | 16.66:1 sobre background |
| `--card` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--card-foreground` | `oklch(0.208 0.04 266)` | `#0F172A` | |
| `--popover` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--popover-foreground` | `oklch(0.208 0.04 266)` | `#0F172A` | |
| `--primary` | `oklch(0.511 0.23 277)` | `#4F46E5` | Índigo. Hover `#4338CA` (`oklch(0.457 0.215 277)`) |
| `--primary-foreground` | `oklch(1 0 0)` | `#FFFFFF` | 6.29:1 sobre primary (7.90:1 sobre hover) |
| `--secondary` | `oklch(0.958 0.02 280)` | `#EEF0FF` | primary-subtle |
| `--secondary-foreground` | `oklch(0.457 0.215 277)` | `#4338CA` | 6.98:1 |
| `--muted` | `oklch(0.96 0.01 269)` | `#F1F3FA` | Fondos sutiles, cabecera de tabla |
| `--muted-foreground` | `oklch(0.514 0.045 266)` | `#5B6782` | 5.28:1 bg · 5.66:1 card (AA) |
| `--accent` | `oklch(0.958 0.02 280)` | `#EEF0FF` | Hover de filas, ítems de menú (primary-subtle) |
| `--accent-foreground` | `oklch(0.457 0.215 277)` | `#4338CA` | |
| `--destructive` | `oklch(0.52 0.2 27)` | `#C2181D` | 5.85:1 bg. Texto blanco sobre él: ≥ 5.5:1 |
| `--border` | `oklch(0.94 0.013 271)` | `#E8EBF4` | Decorativo |
| `--input` | `oklch(0.652 0.043 270)` | `#858FAB` | Borde de campos, 3.22:1 sobre blanco, 3.01:1 sobre background |
| `--ring` | `oklch(0.585 0.204 277)` | `#6366F1` | Anillo índigo, 4.17:1 sobre background |
| `--sidebar` | `oklch(0.208 0.04 266)` | `#0F172A` | Azul noche (también en claro) |
| `--sidebar-foreground` | `oklch(0.769 0.036 266)` | `#A9B4CC` | 8.58:1 sobre sidebar |
| `--sidebar-primary` | `oklch(0.585 0.204 277)` | `#6366F1` | Logo "G" |
| `--sidebar-primary-foreground` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--sidebar-accent` | `oklch(0.68 0.158 277 / 0.18)` | `rgba(129,140,248,.18)` | Ítem activo |
| `--sidebar-accent-foreground` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--sidebar-border` | `oklch(1 0 0 / 0.08)` | blanco 8 % | Sutil |
| `--sidebar-ring` | `oklch(0.68 0.158 277)` | `#818CF8` | |

### 1.2 Variables shadcn — oscuro (`.dark`)

Azul noche coherente con el claro; el primario sube de luminosidad.

| Variable | oklch | Hex aprox. | Notas |
|---|---|---|---|
| `--background` | `oklch(0.18 0.032 267)` | `#0B1120` | |
| `--foreground` | `oklch(0.96 0.008 266)` | `#EEF2FA` | 16.78:1 |
| `--card` | `oklch(0.21 0.032 265)` | `#111827` | |
| `--card-foreground` | `oklch(0.96 0.008 266)` | `#EEF2FA` | |
| `--popover` | `oklch(0.235 0.034 262)` | `#151E2E` | |
| `--popover-foreground` | `oklch(0.96 0.008 266)` | `#EEF2FA` | |
| `--primary` | `oklch(0.68 0.158 277)` | `#818CF8` | 6.31:1 sobre background |
| `--primary-foreground` | `oklch(0.18 0.032 267)` | `#0B1120` | 6.31:1 |
| `--secondary` | `oklch(0.257 0.036 266)` | `#1B2335` | |
| `--secondary-foreground` | `oklch(0.93 0.01 266)` | `#E3E8F2` | |
| `--muted` | `oklch(0.245 0.034 266)` | `#192133` | |
| `--muted-foreground` | `oklch(0.724 0.04 266)` | `#9AA6C0` | 7.70:1 bg · 7.26:1 card |
| `--accent` | `oklch(0.285 0.06 275)` | `#242C55` | Hover de filas |
| `--accent-foreground` | `oklch(0.93 0.03 275)` | `#E1E4FA` | |
| `--destructive` | `oklch(0.7 0.17 25)` | `#F66D67` | 6.64:1 bg. Texto oscuro sobre él |
| `--border` | `oklch(0.294 0.041 264)` | `#222C41` | Decorativo |
| `--input` | `oklch(0.532 0.048 266)` | `#5F6C89` | 3.37:1 sobre card |
| `--ring` | `oklch(0.68 0.158 277)` | `#818CF8` | |
| `--sidebar` | `oklch(0.171 0.028 267)` | `#0A0F1C` | |
| `--sidebar-foreground` | `oklch(0.769 0.036 266)` | `#A9B4CC` | |
| `--sidebar-primary` | `oklch(0.585 0.204 277)` | `#6366F1` | |
| `--sidebar-primary-foreground` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--sidebar-accent` | `oklch(0.68 0.158 277 / 0.18)` | `rgba(129,140,248,.18)` | |
| `--sidebar-accent-foreground` | `oklch(1 0 0)` | `#FFFFFF` | |
| `--sidebar-border` | `oklch(1 0 0 / 0.08)` | blanco 8 % | |
| `--sidebar-ring` | `oklch(0.68 0.158 277)` | `#818CF8` | |

### 1.3 Estados semánticos (extender el tema)

Cada estado tiene 3 variables: `--<estado>` (texto/icono/borde fuerte), `--<estado>-foreground` (texto sobre fondo sólido) y `--<estado>-subtle` (fondo de badge/alerta). Texto `--<estado>` sobre `--background` o `--card` ≥ 4.5:1 en ambos temas.

| Estado | Claro `--x` | Oscuro `--x` | Claro `--x-subtle` | Oscuro `--x-subtle` | Uso |
|---|---|---|---|---|---|
| `success` (teal) | `oklch(0.511 0.086 186)` `#0F766E` (5.11:1 bg · 4.88:1 sobre subtle) | `oklch(0.785 0.133 182)` `#2DD4BF` (10.12:1) | `oklch(0.958 0.02 185)` `#E3F6F3` | `oklch(0.28 0.037 210)` | Pagado, entregado, en stock, confirmado |
| `warning` | `oklch(0.5 0.11 70)` `#8A5600` (5.89:1) | `oklch(0.8 0.14 80)` `#EDB345` (10.10:1) | `oklch(0.96 0.05 85)` | `oklch(0.28 0.05 80)` | Stock bajo, pago parcial, borrador por vencer |
| `destructive` (error) | `oklch(0.52 0.2 27)` `#C2181D` (5.85:1) | `oklch(0.7 0.17 25)` `#F66D67` (6.64:1) | `oklch(0.96 0.03 25)` | `oklch(0.27 0.06 25)` | Error, anulado, agotado |
| `info` (índigo) | `oklch(0.457 0.215 277)` `#4338CA` (6.98:1 sobre subtle) | `oklch(0.785 0.104 275)` `#A5B4FC` (7.46:1) | `oklch(0.958 0.02 280)` `#EEF0FF` | `oklch(0.279 0.082 275)` | Informativo, en despacho, preparando |

`--<estado>-foreground`: claro `oklch(1 0 0)` (`oklch(0.985 0 0)` en warning/destructive); oscuro `oklch(0.18 0.032 267)`. Warning y destructive se mantienen del estilo anterior.
Regla: **nunca solo color**; todo estado lleva icono + texto (por ejemplo, punto o ícono Lucide y la palabra "Pagado").

### 1.4 Gráficas (`--chart-1..5`, `--chart-base`)

Familia índigo/teal; distinguibles entre sí y seguras con daltonismo; las series se diferencian también por etiqueta, forma o patrón.
`--chart-base` (`#D7DAFE`, `oklch(0.897 0.049 282)`) es la barra base/histórica; la serie principal es `--chart-1` (`#4F46E5`).

| Variable | Claro | Oscuro |
|---|---|---|
| `--chart-1` | `oklch(0.511 0.23 277)` (índigo) | `oklch(0.68 0.158 277)` |
| `--chart-2` | `oklch(0.6 0.104 185)` (teal) | `oklch(0.785 0.133 182)` |
| `--chart-3` | `oklch(0.68 0.15 75)` (ámbar) | `oklch(0.8 0.14 80)` |
| `--chart-4` | `oklch(0.58 0.17 310)` (violeta) | `oklch(0.74 0.15 310)` |
| `--chart-5` | `oklch(0.554 0.041 257)` (pizarra) | `oklch(0.7 0.03 258)` |
| `--chart-base` | `oklch(0.897 0.049 282)` | `oklch(0.34 0.07 277)` |

---

## 2. Tipografía

| Rol | Fuente | Pesos | Notas |
|---|---|---|---|
| Títulos (h1, h2) y cifras destacadas (KPIs, totales) | **Space Grotesk** (variable) — token `--font-heading`, utilidad `font-heading` | 500, 600, 700 | `tabular-nums` en cifras; clase `.kpi` |
| Interfaz y texto | **Inter** (variable) | 400, 500, 600 | `font-feature-settings: "cv11", "ss01", "tnum"` donde haya cifras |
| Mono (SKU, códigos, IDs, números de venta, cifras de tabla/código) | **JetBrains Mono** | 400, 500 | Solo en datos tipo código |

- Cifras: `font-variant-numeric: tabular-nums` en **toda** columna numérica, totales y KPIs. Alinear a la derecha.
- Sin Fira Code ni fuentes decorativas. Máximo 3 familias, cada una con rol fijo (títulos / texto / código).
- Carga: autohospedar (`@fontsource-variable/inter`, `@fontsource-variable/space-grotesk`, `@fontsource-variable/jetbrains-mono`); evita depender de Google Fonts en pantallas con mala conexión. `font-display: swap`.
- Pila de respaldo: `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

| Token | Tamaño / interlineado | Peso | Uso |
|---|---|---|---|
| `text-xs` | 12 / 16 | 500 | Badges, metadatos, encabezado de tabla (mayúsculas no; usar peso 500) |
| `text-sm` | 13 / 20 | 400 | **Base de la interfaz densa**: celdas, menús, etiquetas |
| `text-base` | 14 / 22 | 400 | Cuerpo, formularios, descripciones |
| `text-lg` | 16 / 24 | 600 | Título de tarjeta o sección |
| `text-xl` | 20 / 28 | 600 | Título de página |
| `text-2xl` | 24 / 32 | 600 | Cifras KPI secundarias |
| `text-3xl` | 30 / 36 | 600 | Cifra KPI principal, total de venta |

- En móvil, los campos de texto usan 16 px para evitar el zoom automático de iOS.
- Interlineado ≥ 1.4 en párrafos; ancho de línea de lectura ≤ 70 caracteres.
- Space Grotesk solo en h1/h2 y cifras KPI; h3 y menores en Inter. Letter-spacing: `-0.01em` en títulos ≥ 20 px; `0` en el resto.

### Formato de datos (es-GT)

| Dato | Formato | Implementación |
|---|---|---|
| Moneda | `Q 1,234.50` (símbolo y espacio, coma de millares, punto decimal, 2 decimales) | `Intl.NumberFormat('es-GT', {style:'currency', currency:'GTQ'})` y verificar el resultado; centralizar en `src/lib/format.ts` |
| Cantidades | Enteros sin decimales salvo unidades fraccionarias | `tabular-nums`, alineado a la derecha |
| Fecha | `10 dic 2026`; con hora `10 dic 2026, 14:30` (24 h) | `timeZone: 'America/Guatemala'` siempre |
| Relativa | "hace 5 min", "ayer" solo en feeds; en tablas, fecha absoluta | |
| Montos negativos | `-Q 120.00` con color `destructive` **y** signo | |

---

## 3. Espaciado, radios, sombras, movimiento

### Espaciado (base 4 px)

`1=4 · 2=8 · 3=12 · 4=16 · 5=20 · 6=24 · 8=32 · 10=40 · 12=48 · 16=64`

| Contexto | Valor |
|---|---|
| Padding de página | 16 (móvil) · 24 (escritorio) |
| Padding de tarjeta | 16 (denso) · 20 (normal) |
| Separación entre secciones | 24 |
| Separación entre campos de formulario | 16 (entre campos) · 6 (etiqueta a campo) |
| Celdas de tabla | 8 vertical × 12 horizontal (denso) |
| Gap en toolbars | 8 |

### Radios (`--radius: 0.75rem`)

| Token | Valor | Uso |
|---|---|---|
| `--radius-sm` | 6 px | Badges, checkboxes, chips |
| `--radius-md` | 10 px | Botones, campos, ítems de menú (controles) |
| `--radius-lg` | 12 px | Popovers, menús, contenedores de tabla |
| `--radius-xl` | 14 px | Tarjetas, diálogos, hojas inferiores |
| `full` | 9999 px | Avatares, indicadores de estado (punto) |

### Sombras (suaves; en oscuro se usa borde, no sombra)

| Token | Valor claro | Uso |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgba(16,24,40,0.04), 0 8px 24px rgba(16,24,40,0.05)` | Tarjetas y KPIs (utilidad `shadow-card`) |
| `--shadow-primary` | `0 1px 2px rgba(79,70,229,0.25), 0 4px 12px rgba(79,70,229,0.18)` | Botón primario, sombra índigo sutil (`shadow-primary`) |
| `--shadow-xs` | `0 1px 2px 0 oklch(0.208 0.04 266 / 0.05)` | Campos |
| `--shadow-md` | `0 4px 8px -2px oklch(0.208 0.04 266 / 0.10), 0 2px 4px -2px oklch(0.208 0.04 266 / 0.06)` | Popovers, menús |
| `--shadow-lg` | `0 12px 24px -6px oklch(0.208 0.04 266 / 0.16)` | Diálogos |

En oscuro: sin `shadow-card` ni `shadow-primary` (se sustituyen por `border` de 1 px); la elevación se comunica subiendo la luminosidad de `--card`/`--popover`.

### Movimiento

| Uso | Duración | Curva |
|---|---|---|
| Hover, foco, toggles | 120 ms | `ease-out` |
| Menús, popovers, tooltips | 150 ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Diálogos, hojas | 200 ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
- Solo `opacity` y `transform`; nunca animar ancho/alto de tablas.
- Respetar `prefers-reduced-motion: reduce` (sin desplazamientos; solo fundidos).
- Sin animaciones decorativas ni de entrada en listas.

### Capas (z-index)

`sticky header 10 · sidebar 20 · dropdown/popover 50 · diálogo 60 · toast 70`

---

## 4. Layout y responsivo

- Mobile-first con puntos de quiebre Tailwind: `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`. Probar en 390, 834 y 1512 px.
- Escritorio: barra lateral de 224 px (colapsable a 56 px) + encabezado de página fijo con título, acciones y ⌘K.
- Móvil: navegación inferior de ≤ 5 destinos; resto en "Más". Sin scroll horizontal de página (solo dentro de tablas, con la primera columna fija).
- Contenido máximo: 1280 px en pantallas de lectura/formularios; las tablas y el POS usan todo el ancho.
- Áreas táctiles ≥ 44 × 44 px en móvil (POS, despacho, nav); en escritorio se admite 32 px de alto de control con 8 px de separación.
- Reservar espacio para imágenes y gráficas (sin saltos de layout, CLS < 0.1).

---

## 5. Componentes y reglas por patrón

### 5.0 Patrón del login

Pantalla dividida: formulario en tarjeta a la izquierda; panel derecho azul noche (`--sidebar`, `#0F172A`) con retícula de puntos `background-image: radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px); background-size: 22px 22px;`, logo "G" (`--sidebar-primary`) y una frase breve de marca. En móvil se oculta el panel derecho. Es el único uso decorativo permitido.

### 5.1 Botones

| Variante | Uso |
|---|---|
| `default` (primary) | **Una** acción principal por vista; hover `#4338CA`, sombra `shadow-primary` |
| `secondary` / `outline` | Acciones alternas |
| `ghost` | Acciones en filas y toolbars |
| `destructive` | Anular, eliminar; siempre con confirmación |

Alturas: `sm` 28 · `md` 32 (por defecto escritorio) · `lg` 40 · `touch` 44 (móvil/POS). Botón con carga: deshabilitado + spinner + texto ("Guardando…"); evita doble envío. Botón solo con icono: `aria-label` obligatorio y tooltip.

### 5.2 Tablas densas

- Fila de 36 px (denso, por defecto) · 44 px (cómodo, opción del usuario) · 56 px en móvil con tarjetas.
- Encabezado sticky, fondo `--muted`, texto `text-xs` peso 500 en `--muted-foreground`. Sin cebra; separador de 1 px con `--border`; hover de fila con `--accent`.
- Columnas numéricas y de dinero: alineadas a la derecha, `tabular-nums`; texto a la izquierda; estado centrado o a la izquierda con badge.
- Acciones de fila: menú `⋯` al final (siempre visible en táctil; en escritorio puede aparecer al hover **y** al foco). La acción primaria de la fila es hacer clic en la fila o en el nombre (enlace real).
- Toolbar sobre la tabla: búsqueda, filtros como chips removibles, ordenar, columnas visibles, exportar. El conteo ("124 productos") siempre visible.
- Orden: `aria-sort` en el encabezado activo; indicador de flecha además del color.
- Selección múltiple: casilla en la primera columna; barra de acciones masivas aparece al seleccionar.
- Paginación (cursor/offset) o scroll virtual desde 200 filas; mostrar el rango "1–50 de 124".
- Estado vacío con acción ("Aún no hay productos. Crear producto"); estado de carga con esqueleto de las mismas filas; estado de error con reintento.
- Móvil: la tabla se convierte en lista de tarjetas (nombre, dato clave, estado) o conserva scroll horizontal con columna fija; nunca texto truncado sin forma de ver el valor completo (tooltip/detalle).
- **Staff:** las columnas de montos (precio, costo, total, margen) no se renderizan, no solo se ocultan con CSS.

### 5.3 Formularios

- Etiqueta visible arriba del campo (nunca solo placeholder). Texto de ayuda debajo en `--muted-foreground`. Obligatorios marcados con "(obligatorio)" o asterisco más `aria-required`; los opcionales se rotulan "(opcional)" si son minoría.
- Error junto al campo, en `--destructive` con icono; `aria-invalid` + `aria-describedby`; al enviar con errores, el foco va al primer campo inválido y se resume arriba solo si hay más de 3.
- Validación al salir del campo (`onBlur`) y al enviar; no mientras se escribe, salvo contadores o formato.
- Dos columnas en escritorio para formularios largos; una columna en móvil. Agrupar con títulos de sección; revelación progresiva para campos avanzados.
- Teclado: `Enter` envía en formularios de una línea; `Esc` cierra diálogos; orden de tabulación lógico; `inputmode="decimal"` en montos, `inputmode="numeric"` en cantidades y teléfono `tel`.
- Campos de dinero: prefijo "Q", alineados a la derecha, 2 decimales al salir del campo.
- Cambios sin guardar: aviso al salir. Guardado: toast corto de éxito; los errores se muestran en contexto, no solo en toast.
- Altura de campo 32 px escritorio · 44 px móvil; borde `--input`, foco con anillo.

### 5.4 Foco y accesibilidad

- **Foco visible siempre**: anillo de 2 px `--ring` con desfase de 2 px (`focus-visible:ring-2 ring-ring ring-offset-2 ring-offset-background`). Prohibido `outline: none` sin sustituto.
- Contraste: texto ≥ 4.5:1; texto grande (≥ 18 px o 14 px negrita) y componentes de UI/iconos informativos ≥ 3:1; estados deshabilitados exentos pero legibles (opacidad ≥ 0.5).
- Todo operable con teclado; atajos globales documentados (⌘K búsqueda, `N` nueva en listas, `/` enfocar búsqueda).
- Semántica: `<table>` real con `<th scope>`, `<caption>` o `aria-label`; regiones `main`, `nav`, `aside`; un solo `h1` por pantalla.
- Anuncios: toasts y errores en `aria-live="polite"` (errores críticos `assertive`).
- Íconos: Lucide (SVG), 16 px en controles densos y 20 px en navegación; nunca emojis como iconos; los decorativos con `aria-hidden`.
- Objetivo táctil ≥ 44 px en móvil; `cursor-pointer` en elementos clicables.
- Soporte de tema: respeta `prefers-color-scheme` por defecto, con selector manual (Claro / Oscuro / Sistema) persistido.
- Texto en español con tildes correctas; `lang="es"` en `<html>`.

### 5.5 Estados y retroalimentación

| Situación | Patrón |
|---|---|
| Éxito de acción | Toast 4 s, no bloquea; con "Deshacer" cuando sea reversible |
| Error de validación | En el campo |
| Error de carga | Alerta en línea con reintento; el toast solo complementa |
| Acción destructiva | Diálogo de confirmación con el nombre del objeto y botón `destructive` con verbo ("Anular venta") |
| Carga < 1 s | Sin indicador o spinner mínimo; > 1 s esqueleto |
| Vacío | Texto breve + acción primaria |
| Sin permiso | Ocultar lo que no corresponde; las reglas del negocio lo hacen cumplir |

Badges de estado (`text-xs`, radio `sm`, punto de 6 px + texto, fondo `--<estado>-subtle`):

| Dominio | Estados → color |
|---|---|
| Venta | Borrador → gris · Confirmada → info · Pagada → success · Pago parcial → warning · Anulada → destructive |
| Despacho | Pendiente → warning · Preparando → info · Entregado → success · Cancelado → destructive |
| Inventario | En stock → success · Stock bajo → warning · Agotado → destructive |
| Compra | Borrador → gris · Ordenada → info · Recibida → success · Anulada → destructive |

### 5.6 Gráficas y KPIs

- Tarjeta KPI: etiqueta `text-xs` muted, cifra `text-2xl/3xl` en Space Grotesk (`.kpi`) con `tabular-nums`, variación con signo, icono y color (nunca solo color).
- Leyenda y tooltip siempre; ejes con valores en GTQ formateados; rejilla sutil con `--border`.
- Máximo 5 series; si hay más, agrupar en "Otros". Alternativa en tabla accesible disponible.

---

## 6. Rendimiento e implementación

- Tokens como variables CSS en `src/index.css` (Tailwind v4: `@theme inline` mapeando `--color-*` a las variables); sin hex crudo en componentes.
- Modo oscuro por clase `.dark` en `<html>`.
- Imágenes de producto: `https` (Drive), `loading="lazy"`, ancho/alto reservados, marcador de posición con inicial si falla.
- Listas largas: paginación o virtualización; debounce de 250 ms en búsquedas.
- Sin dependencias de fuentes externas en tiempo de ejecución.

## 7. Lista de verificación previa a la entrega

- [ ] Claro y oscuro revisados; contraste de texto ≥ 4.5:1
- [ ] Foco visible en todos los interactivos; navegación completa con teclado
- [ ] Probado en 390, 834 y 1512 px; sin scroll horizontal de página
- [ ] Cifras con `tabular-nums` y alineadas a la derecha; formato `Q 1,234.50` y `America/Guatemala`
- [ ] Estados vacío, carga y error presentes
- [ ] Estados con icono + texto, no solo color
- [ ] Staff sin montos (no renderizados)
- [ ] `prefers-reduced-motion` respetado
- [ ] Sin emojis como iconos; Lucide en SVG
- [ ] Textos en español con tildes

## 8. Evitar (anti-patrones)

Ornamentación, degradados decorativos (la retícula de puntos del login es el único adorno permitido), glassmorphism y sombras pesadas · acento ámbar como CTA · color como único indicador · placeholder como etiqueta · tablas sin filtros ni búsqueda · hover como única vía de acceso a una acción · animaciones de entrada en listas · mezclar estilos planos y esqueumórficos · hex crudos en componentes.
