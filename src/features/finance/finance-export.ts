import { dateInGuatemala, todayInGuatemala } from '@/lib/format'
import { categoryLabel, FINANCE_METHOD_LABELS, isFinanceMethod, MOVEMENT_TYPE_LABELS, type FinanceFilters, type FinanceRow } from './types'

/** Celda CSV: entre comillas si lleva coma, comillas o salto; neutraliza fórmulas (=, +, -, @) para Excel. */
function cell(value: string | number): string {
  let text = String(value)
  const isNumber = /^-?\d+(\.\d+)?$/.test(text)
  if (!isNumber && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(lines: (string | number)[][]): string {
  // BOM para que Excel lea UTF-8 (tildes y «ñ»); CRLF como espera Excel.
  return '﻿' + lines.map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n'
}

const money = (cents: number) => (cents / 100).toFixed(2)
const toCents = (n: number) => Math.round(n * 100)

function methodLabel(method: string): string {
  return isFinanceMethod(method) ? FINANCE_METHOD_LABELS[method] : method
}

function originLabel(row: FinanceRow): string {
  if (row.referenceType === 'sale') return 'Venta'
  if (row.referenceType === 'purchase_order') return 'Compra'
  return 'Manual'
}

type Period = Pick<FinanceFilters, 'from' | 'to'>

export function periodLabel({ from, to }: Period): string {
  if (from && to) return `${from} a ${to}`
  if (from) return `Desde ${from}`
  if (to) return `Hasta ${to}`
  return 'Todo el historial'
}

/** Un movimiento por fila; ingreso y egreso en columnas separadas para sumar en Excel. */
export function movementsCsv(rows: FinanceRow[]): string {
  const lines: (string | number)[][] = [['Fecha', 'Tipo', 'Categoría', 'Método', 'Descripción', 'Origen', 'Ingreso', 'Egreso']]
  for (const r of rows) {
    const cents = toCents(r.amount)
    lines.push([
      dateInGuatemala(r.movementDate),
      MOVEMENT_TYPE_LABELS[r.type],
      categoryLabel(r),
      methodLabel(r.method),
      r.description ?? '',
      originLabel(r),
      r.type === 'income' ? money(cents) : '',
      r.type === 'expense' ? money(cents) : '',
    ])
  }
  return toCsv(lines)
}

type Bucket = { income: number; expense: number; count: number }

function group(rows: FinanceRow[], key: (r: FinanceRow) => string): [string, Bucket][] {
  const map = new Map<string, Bucket>()
  for (const r of rows) {
    const k = key(r)
    const b = map.get(k) ?? { income: 0, expense: 0, count: 0 }
    if (r.type === 'income') b.income += toCents(r.amount)
    else b.expense += toCents(r.amount)
    b.count += 1
    map.set(k, b)
  }
  return [...map.entries()]
}

const bucketLine = (label: string, b: Bucket) => [label, money(b.income), money(b.expense), money(b.income - b.expense), b.count]

/** Totales del periodo, por mes, por categoría y por método. */
export function summaryCsv(rows: FinanceRow[], businessName: string, period: Period): string {
  const [, total] = group(rows, () => 'total')[0] ?? ['total', { income: 0, expense: 0, count: 0 }]
  const header = ['', 'Ingresos', 'Egresos', 'Neto', 'Movimientos']
  const lines: (string | number)[][] = [
    ['Negocio', businessName],
    ['Periodo', periodLabel(period)],
    ['Generado', todayInGuatemala()],
    ['Moneda', 'GTQ'],
    [],
    ['Totales', 'Ingresos', 'Egresos', 'Neto', 'Movimientos'],
    bucketLine('Periodo', total),
    [],
    ['Por mes', ...header.slice(1)],
    ...group(rows, (r) => dateInGuatemala(r.movementDate).slice(0, 7))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, b]) => bucketLine(k, b)),
    [],
    ['Por categoría', ...header.slice(1)],
    ...group(rows, (r) => categoryLabel(r))
      .sort(([, a], [, b]) => b.income + b.expense - (a.income + a.expense))
      .map(([k, b]) => bucketLine(k, b)),
    [],
    ['Por método', ...header.slice(1)],
    ...group(rows, (r) => methodLabel(r.method))
      .sort(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([k, b]) => bucketLine(k, b)),
  ]
  return toCsv(lines)
}

/** Nombre de archivo seguro: «finanzas-movimientos-mi-negocio-2026-12-12.csv». */
export function exportFileName(kind: 'movimientos' | 'resumen', businessName: string): string {
  const slug = businessName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return `finanzas-${kind}-${slug || 'negocio'}-${todayInGuatemala()}.csv`
}

/** Descarga en el navegador; en la app de Mac la intercepta el diálogo «Guardar como…». */
export function downloadCsv(content: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
