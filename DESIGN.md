---
name: Gestia
description: Gestión moderna, clara y tranquila para negocios pequeños de Guatemala.
colors:
  primary: "oklch(0.511 0.23 277)"
  primary-dark: "oklch(0.68 0.158 277)"
  background: "oklch(0.976 0.007 269)"
  background-dark: "oklch(0.18 0.032 267)"
  foreground: "oklch(0.208 0.04 266)"
  sidebar: "oklch(1 0 0)"
  sidebar-dark: "oklch(0.171 0.028 267)"
  success: "oklch(0.511 0.086 186)"
  warning: "oklch(0.5 0.11 70)"
  destructive: "oklch(0.52 0.2 27)"
  info: "oklch(0.457 0.215 277)"
typography:
  ui:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  title:
    fontFamily: "Space Grotesk, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.01em"
  data:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
rounded:
  sm: "6px"
  md: "10px"
  lg: "12px"
  xl: "14px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: "32px"
    padding: "0 12px"
---

# Gestia — Sistema de diseño (el porqué)

> Los **valores** de los tokens (paleta completa en claro y oscuro, escalas, sombras, reglas de tablas y formularios) viven en
> [`design-system/gestia/MASTER.md`](design-system/gestia/MASTER.md). Este archivo explica **por qué** y **cómo decidir**.
> Si algo de aquí contradice a MASTER en un valor concreto, manda MASTER.

## Overview

**Qué es.** Gestia es la herramienta de trabajo diaria de dueños y personal de negocios pequeños en Guatemala: catálogo, inventario, ventas, despacho, compras, finanzas y dashboards. Se usa en la caja, en la bodega, en el celular y en el escritorio, muchas veces con prisa y con conexión irregular.

**Superficie: producto (modo Operar).** No es una página de marketing. La ambición se expresa como precisión, rapidez y restricción; los patrones conocidos ganan a los originales. Referencias de sensación: Linear (densidad y teclado) y Stripe Dashboard (claridad de datos y dinero).

**Personas.**
- **Dueño/administrador:** revisa, decide, ve montos y finanzas. Necesita panorama y confianza en las cifras.
- **Staff (caja, bodega, despacho):** ejecuta rápido, a veces con una mano y de pie. **No ve montos.** Necesita acciones grandes, claras y sin ruido.

**Marca en una frase:** *el socio ordenado y sereno que te devuelve el control del negocio.*

**Estilo visual (aprobado):** moderno, con sensación de tecnología, tranquilidad y profesionalismo. Índigo y teal sobre fondos azulados, sidebar que sigue al tema (blanco en claro, azul noche en oscuro), tarjetas redondeadas con sombra suave y títulos en Space Grotesk.

**Atributos:** claro · moderno · sereno · confiable · rápido · cercano.
**Tono de voz:**
- Español de Guatemala, neutro y cálido; **tuteo** ("Crea tu primer producto"), sin voseo ni modismos marcados, sin tecnicismos.
- Frases cortas con verbos de acción: "Registrar cobro", "Anular venta", "Recibir compra". El botón dice lo que hace, no "Aceptar".
- Errores: qué pasó + qué hacer, sin culpar. "No se pudo guardar. Revisa la conexión e inténtalo de nuevo."
- Cifras siempre en formato local: `Q 1,234.50`, fechas `10 dic 2026`, zona `America/Guatemala`.
- Sin signos de exclamación ni emojis en la interfaz; sin humor en errores ni en dinero. Tildes y ñ siempre correctas.

## Principios

1. **El dato manda.** Cada pantalla existe para leer o registrar un dato. La decoración compite con la información, así que se elimina.
2. **Densidad con aire.** Mucha información por pantalla, pero con jerarquía clara: tipografía en 2–3 niveles, separadores finos y alineación estricta. Denso no es apretado.
3. **Rápido en las manos.** Todo se puede hacer con teclado (⌘K, atajos, Enter/Esc) y con una sola mano en el celular. Menos clics para lo frecuente (vender, despachar).
4. **Dinero sin ambigüedad.** Cifras tabulares, alineadas a la derecha, con moneda explícita. Totales y saldos nunca se truncan ni dependen del color.
5. **Mostrar solo lo que corresponde.** El staff no ve montos: la interfaz no los renderiza (no los esconde con CSS) y las reglas del negocio lo hacen cumplir. Un rol, una interfaz coherente.
6. **Un estado, tres señales.** Color + icono + texto. Funciona en daltonismo, sol directo y pantallas baratas.
7. **Previsible antes que ingenioso.** Mismo botón en el mismo sitio, mismas palabras para lo mismo, mismos patrones en todos los módulos.
8. **Claro y oscuro de primera clase.** Ambos pasan AA; ninguno es una inversión automática.
9. **Tolerante a mala conexión.** Estados de carga, error y reintento explícitos; nada de pantallas en blanco.

## Colors

Un acento principal: **índigo** (`primary`, `#4F46E5`), con **teal** para éxito. Neutros azulados (matiz ~266–270). **El tema cambia todo, sin excepciones:** en claro, sidebar, navegación inferior, menú móvil, menús y el panel de acceso son claros (sidebar blanco con borde `border`, texto gris `sidebar-foreground`, activo con fondo índigo suave `sidebar-accent` y texto `foreground`); en oscuro, todo azul noche. Ningún componente fija colores de un solo tema. Estados: teal (éxito), ámbar (aviso), rojo (error), índigo (info). Todo en `oklch`, con contraste AA verificado en ambos temas.

- **Estrategia de color: restringida.** El primario aparece solo en la acción principal, el elemento activo de navegación, enlaces, selección, foco y la serie principal de gráficas. El 90 % de la pantalla es neutral.
- **El color nunca va solo.** Los estados llevan icono y texto.
- **Ámbar no es CTA.** Se reserva para "aviso" (stock bajo, pago parcial).
- Los rojos son para error y acciones destructivas, no para decorar ni para "ofertas".
- Dinero negativo: signo `-` + `destructive`. Variación positiva: signo `+` + `success`.
- Valores exactos y variables shadcn: ver MASTER §1.

## Typography

**Space Grotesk** para títulos (h1, h2) y cifras destacadas (KPIs, totales); **Inter** para el texto de la interfaz; **JetBrains Mono** solo para SKU, códigos e identificadores. Base de **13 px** en la interfaz densa y 14 px en formularios y lectura; 16 px en campos móviles.

- Jerarquía con **peso y tamaño**; cada familia tiene un rol fijo (títulos / texto / código). Pesos: 400, 500, 600.
- Cifras con `tabular-nums` siempre que haya columnas, totales o KPIs.
- Títulos de página 20 px/600 (Space Grotesk); KPIs 24–30 px/600; encabezados de tabla 12 px/500 en gris, sin mayúsculas forzadas.
- Escala completa y reglas de formato de datos: MASTER §2.

## Layout

- **Estructura común:** barra lateral (módulos activos, selector de negocio), encabezado de página con título y acciones, búsqueda global ⌘K, menú de usuario y **botón de tema** (sol/luna) visible: en el pie del sidebar, arriba a la derecha en móvil y en las pantallas de acceso. La opción «Sistema» vive en el menú de usuario; por defecto se sigue al sistema. En el celular, navegación inferior de ≤ 5 destinos.
- **Ritmo de 4 px**; páginas con 16 px (móvil) o 24 px (escritorio) de padding. Tarjetas y tablas sobre fondo `background`, con borde fino y la sombra suave `shadow-card`.
- **Ancho:** formularios y lectura ≤ 1280 px; tablas, POS y despacho a todo el ancho.
- **Sin tarjetas dentro de tarjetas.** Agrupar con títulos y espacio; una tarjeta por unidad de contenido.
- Responsivo con prioridad móvil en POS y despacho; las listas pasan a tarjetas en pantallas angostas.

## Elevation & Depth

Superficies limpias con **borde de 1 px y sombra suave** en tarjetas (`shadow-card`); sombra índigo sutil (`shadow-primary`) solo en el botón primario; sombras mayores solo para capas flotantes. En oscuro, elevar = más luminosidad de superficie + borde, sin sombras. Sin glassmorphism, sin degradados decorativos, sin brillos. Escala en MASTER §3.

## Shapes

Radios suaves y consistentes: 6 px (badges), 10 px (botones y campos), 12 px (popovers), 14 px (tarjetas y diálogos). Nada completamente redondeado salvo avatares y puntos de estado. Sin esquinas mezcladas dentro de un mismo grupo.

## Components

Basados en **shadcn/ui** con los tokens de MASTER. Reglas clave (detalle en MASTER §5):

- **Botones:** una acción primaria por vista; verbo concreto; destructivos siempre con confirmación que nombra el objeto.
- **Tablas:** fila de 36 px, encabezado fijo, números a la derecha, filtros como chips, conteo visible, estados vacío/carga/error.
- **Formularios:** etiqueta visible arriba, error junto al campo, validación al salir del campo, foco al primer error.
- **Badges de estado:** punto + texto, color semántico; vocabulario fijo por dominio (venta, despacho, inventario, compra).
- **Foco:** anillo de 2 px siempre visible.

## Patrones por tipo de pantalla

### Listas (catálogo, inventario, clientes, proveedores, compras)
- Encabezado: título, conteo, botón primario ("Nuevo producto") a la derecha, búsqueda y filtros debajo.
- Tabla densa con columnas útiles por defecto y un selector de columnas; ordenar por cualquier columna numérica o de fecha; clic en la fila abre el detalle (panel lateral o página).
- Acciones masivas al seleccionar; exportar CSV como acción secundaria (botón `outline` en el encabezado), respetando los filtros activos.
- **Una acción de crear por pantalla:** vive en el encabezado. El estado vacío no la repite: explica y apunta a ella ("Aún no hay productos. Usa **Nuevo producto** para crear el primero."). Con filtros activos, el vacío ofrece solo "Quitar filtros".
- En móvil: lista de tarjetas con nombre, dato clave y estado; filtros en una hoja inferior.
- Inventario: la existencia y el estado (En stock / Stock bajo / Agotado) siempre visibles; mínimos editables en línea.

### Formularios (producto, cliente, compra, ajustes)
- Una columna en móvil, dos en escritorio solo cuando los campos son cortos y relacionados. Secciones con título; avanzados plegados.
- Etiquetas arriba, ayuda breve debajo, errores junto al campo y en el resumen solo si son varios.
- Barra de acciones fija al pie en formularios largos: "Guardar" (primario) y "Cancelar".
- Campos de dinero con prefijo "Q" y teclado numérico; imagen de producto por URL https (Drive) con vista previa y respaldo con inicial.
- Cambios sin guardar avisan al salir; guardar muestra confirmación breve.

### POS / nueva venta
La pantalla más crítica y la más usada. Prioridad: velocidad y cero errores de dinero.
- Búsqueda de producto siempre enfocada (código de barras, SKU, nombre); `Enter` agrega, cantidades con teclado.
- Dos zonas: **catálogo/búsqueda** y **carrito**. En escritorio lado a lado; en móvil, carrito como hoja inferior con el total siempre visible.
- Carrito: líneas con cantidad editable, precio, subtotal; promoción aplicada visible y explicada; el **total** es el elemento más grande de la pantalla (30 px, tabular).
- Flujo: borrador → confirmar → cobrar. Cobro con método, monto recibido y cambio calculado; pago parcial permitido y rotulado.
- Objetivos táctiles de 44 px; acciones destructivas (quitar línea, anular) con deshacer o confirmación.
- Tras confirmar: recibo imprimible (sin IVA) y botón claro de "Nueva venta".
- El staff con rol de caja ve lo que necesita para cobrar; los montos que su rol no deba ver no se renderizan.

### Despacho (staff, sin montos)
- Cola de pedidos por estado (Pendiente → Preparando → Entregado), ordenada por antigüedad/urgencia.
- Tarjetas grandes y legibles a distancia: cliente, dirección, productos y cantidades, notas. **Sin precios, totales ni cobros.**
- Un botón principal por tarjeta que avanza el estado ("Marcar preparado", "Marcar entregado"); acción inversa o corrección accesible pero secundaria.
- Optimizado para móvil/tablet con una mano: objetivos de 44 px, buena legibilidad con luz fuerte, actualización fácil de la cola.

### Dashboards
- Arriba, 3–5 KPIs con comparación contra el periodo anterior; debajo, gráficas y listas accionables ("Stock bajo", "Pagos pendientes").
- Un filtro de periodo global; fechas en `America/Guatemala`.
- Gráficas simples (línea, barras), leyenda y tooltip, valores en GTQ; siempre con alternativa en tabla.
- El dashboard financiero y todo monto: solo dueño/admin.
- **Finanzas → Exportar:** menú con "Movimientos (CSV)" y "Resumen (CSV)" (totales del periodo, por categoría y por mes). Respeta los filtros; CSV UTF-8 con BOM, separador coma y montos con punto decimal sin símbolo, para Excel y Numbers. El archivo se genera en el equipo.

### Ajustes, inicio de sesión y onboarding
- Login y registro: pantalla dividida; formulario a la izquierda con una acción y mensajes de error claros, y a la derecha un panel con el color del sidebar (claro u oscuro según el tema) y **retícula de puntos** (`radial-gradient(color-mix(in oklch, var(--sidebar-foreground) 14%, transparent) 1px, transparent 1px)` a 22 px), logo "G" y una frase de marca. Sin ilustraciones; el panel se oculta en móvil.
- Onboarding: crear negocio o aceptar invitación en pasos cortos; primeras pantallas vacías enseñan y señalan la acción del encabezado ("Usa **Nuevo producto** para crear el primero").

## Do's and Don'ts

**Hacer**
- Reutilizar componentes y patrones antes de inventar uno nuevo.
- Usar solo tokens de MASTER (variables CSS), nunca hex o px sueltos.
- Dar a cada pantalla estados vacío, carga y error.
- Alinear a la derecha y en tabulares todo número.
- Probar en claro y oscuro, en 390, 834 y 1512 px, y con teclado.
- Redactar en español con tildes, tuteo y verbos concretos.

**Evitar**
- Estética de "SaaS genérico": tarjetas idénticas de icono + título + texto, degradados morados o de neón, métricas de relleno, héroes decorativos.
- Glassmorphism, sombras pesadas, bordes de acento a un costado como decoración, texto con degradado.
- Emojis como iconos o decoración (usar Lucide en SVG); animaciones de entrada en listas.
- Color como único indicador de estado; placeholder como etiqueta; texto gris sobre gris por debajo de AA.
- Modales encadenados; tarjetas dentro de tarjetas; tablas sin búsqueda ni filtros.
- Mostrar montos al staff (ni siquiera ocultos con CSS); tecnicismos ("UUID", "JSON") en textos de usuario.
- Textos de relleno, "Aceptar/Cancelar" ambiguos, signos de exclamación, humor en errores.
- Fuentes decorativas o más de tres familias (Space Grotesk, Inter, JetBrains Mono); ámbar como botón principal.

## Icono de la app

- **Marca:** «G» blanca en trazo grueso con extremos redondeados y una **caja teal** (`#2DD4BF`, el inventario) en su interior, sobre índigo `#4F46E5`. Sin degradados ni sombras.
- **Archivos** (`public/`): `favicon.svg` (cuadrado redondeado, radio 116/512), `app-icon.svg` (macOS, con margen de 100/1024), `apple-touch-icon.png` (180), `icon-192.png` e `icon-512.png` (a sangre, *maskable*: la G cabe en la zona segura del 80 %), `manifest.webmanifest` (`theme_color` `#4F46E5`).
- La app de Mac genera su `.icns` desde `app-icon.svg`; la APK usará los PNG.

## Notas de implementación

- Derivado de `ui-ux-pro-max` (estilo Data-Dense Dashboard) y refinado con criterios de `impeccable`/`frontend-design`: identidad contenida, sin plantillas genéricas.
- Pendiente cuando exista código: pasar el detector de `impeccable` sobre las pantallas aprobadas y regenerar este archivo en modo escaneo; añadir `PRODUCT.md` si se quiere formalizar el contexto de producto.
