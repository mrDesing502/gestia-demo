# Gestia Demo

Demo de Gestia, gestión para cualquier negocio: catálogo, inventario, ventas, compras, finanzas y dashboards.

Es una demo con **datos ficticios** (un negocio de ejemplo, «Distribuidora Andina») que se guardan solo en tu navegador. No hay servidor, cuentas ni peticiones de red: puedes vender, comprar y mover stock, y los cambios sobreviven al recargar la página.

## Cómo correrla

```bash
npm install
npm run dev
```

Abre la dirección que muestra la terminal. Otros comandos: `npm test`, `npm run lint` y `npm run build`.

## Publicar en Cloudflare Pages

- Framework: ninguno (sitio estático Vite). Comando de build: `npm run build`. Carpeta de salida: `dist`.
- Sin variables de entorno ni secretos.
- `public/_redirects` hace que las rutas profundas (`/ventas/…`) carguen la app al recargar, y `public/_headers` añade las cabeceras de seguridad y la caché de `/assets/*`.

## Stack

React + Vite + TypeScript, Tailwind + shadcn/ui, TanStack Query. Los datos y las reglas de negocio viven en `src/demo`.

## Licencia

AGPL-3.0. Ver [`LICENSE`](LICENSE).
