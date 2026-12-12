import type { Category, MenuItem, Order, RTable } from '../db/types'
import { dayKey } from './format'

export interface DayReport {
  key: string
  closed: Order[]
  revenue: number
  subtotal: number
  tax: number
  service: number
  tickets: number
  guests: number
  avg: number
  items: number
  byHour: Array<{ h: number; total: number }>
  byCategory: Array<{ id: string; ar: string; en: string; total: number; qty: number }>
  topItems: Array<{ id: string; ar: string; en: string; qty: number; total: number }>
  byTable: Array<{ label: string; total: number; tickets: number }>
}

export function buildReport(
  key: string,
  orders: Order[],
  items: MenuItem[],
  categories: Category[],
  tables: RTable[]
): DayReport {
  const closed = orders.filter((o) => o.status === 'closed' && dayKey(o.closedAt ?? o.createdAt) === key)
  const catOf = new Map(items.map((i) => [i.id, i.categoryId]))
  const catMeta = new Map(categories.map((c) => [c.id, c]))
  const tableLabel = new Map(tables.map((t) => [t.id, t.label]))

  const byHour = Array.from({ length: 24 }, (_, h) => ({ h, total: 0 }))
  const catTotals = new Map<string, { total: number; qty: number }>()
  const itemTotals = new Map<string, { ar: string; en: string; qty: number; total: number }>()
  const tableTotals = new Map<string, { total: number; tickets: number }>()

  let revenue = 0
  let subtotal = 0
  let tax = 0
  let service = 0
  let guests = 0
  let itemCount = 0

  for (const o of closed) {
    revenue += o.total
    subtotal += o.subtotal
    tax += o.tax
    service += o.service
    guests += o.guests
    const h = new Date(o.closedAt ?? o.createdAt).getHours()
    byHour[h].total += o.total
    const tl = tableLabel.get(o.tableId) ?? '—'
    const tt = tableTotals.get(tl) ?? { total: 0, tickets: 0 }
    tableTotals.set(tl, { total: tt.total + o.total, tickets: tt.tickets + 1 })

    for (const l of o.lines) {
      itemCount += l.qty
      const cid = catOf.get(l.itemId) ?? 'other'
      const c = catTotals.get(cid) ?? { total: 0, qty: 0 }
      catTotals.set(cid, { total: c.total + l.price * l.qty, qty: c.qty + l.qty })
      const it = itemTotals.get(l.itemId) ?? { ar: l.nameAr, en: l.nameEn, qty: 0, total: 0 }
      itemTotals.set(l.itemId, { ar: it.ar, en: it.en, qty: it.qty + l.qty, total: it.total + l.price * l.qty })
    }
  }

  return {
    key,
    closed,
    revenue: round(revenue),
    subtotal: round(subtotal),
    tax: round(tax),
    service: round(service),
    tickets: closed.length,
    guests,
    avg: closed.length ? round(revenue / closed.length) : 0,
    items: itemCount,
    byHour,
    byCategory: [...catTotals.entries()]
      .map(([id, v]) => ({
        id,
        ar: catMeta.get(id)?.nameAr ?? id,
        en: catMeta.get(id)?.nameEn ?? id,
        total: round(v.total),
        qty: v.qty
      }))
      .sort((a, b) => b.total - a.total),
    topItems: [...itemTotals.entries()]
      .map(([id, v]) => ({ id, ...v, total: round(v.total) }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10),
    byTable: [...tableTotals.entries()].map(([label, v]) => ({ label, total: round(v.total), tickets: v.tickets })).sort((a, b) => b.total - a.total)
  }
}

function round(n: number) {
  return Math.round(n * 100) / 100
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
