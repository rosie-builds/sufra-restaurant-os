import { db, DEFAULT_SETTINGS } from './db'
import type { CallType, Category, MenuItem, Order, OrderLine, OrderStatus, RTable, Settings } from './types'

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('app')) ?? DEFAULT_SETTINGS
}

function totals(lines: OrderLine[], s: Settings) {
  const subtotal = Math.round(lines.reduce((sum, l) => sum + l.price * l.qty, 0) * 100) / 100
  const tax = Math.round(subtotal * s.taxRate * 100) / 100
  const service = Math.round(subtotal * s.serviceRate * 100) / 100
  return { subtotal, tax, service, total: Math.round((subtotal + tax + service) * 100) / 100 }
}

async function nextCode() {
  const all = await db.orders.toArray()
  const max = all.reduce((m, o) => {
    const n = parseInt(String(o.code).replace('#', ''), 10)
    return Number.isFinite(n) ? Math.max(m, n) : m
  }, 1000)
  return `#${max + 1}`
}

export async function openOrdersForTable(tableId: string) {
  return db.orders.where('tableId').equals(tableId).filter((o) => o.status !== 'closed').toArray()
}

export async function sendOrder(tableId: string, guests: number, lines: OrderLine[], note = '') {
  const s = await getSettings()
  const now = Date.now()
  const order: Order = {
    id: uid('ord'),
    code: await nextCode(),
    tableId,
    guests,
    lines,
    status: 'new',
    note,
    ...totals(lines, s),
    createdAt: now,
    updatedAt: now
  }
  await db.transaction('rw', db.orders, db.dining, async () => {
    await db.orders.put(order)
    await db.dining.update(tableId, { status: 'occupied' })
  })
  return order
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const now = Date.now()
  await db.orders.update(orderId, { status, updatedAt: now })
}

export async function closeTable(tableId: string) {
  const open = await openOrdersForTable(tableId)
  const now = Date.now()
  await db.transaction('rw', db.orders, db.dining, db.calls, async () => {
    for (const o of open) {
      await db.orders.update(o.id, { status: 'closed', closedAt: now, updatedAt: now })
    }
    await db.dining.update(tableId, { status: 'free' })
    const calls = await db.calls.where('tableId').equals(tableId).filter((c) => c.status === 'open').toArray()
    for (const c of calls) await db.calls.update(c.id, { status: 'done', doneAt: now })
  })
}

export async function callStaff(tableId: string, type: CallType) {
  const open = await db.calls.where('tableId').equals(tableId).filter((c) => c.status === 'open' && c.type === type).toArray()
  if (open.length) return open[0]
  const call = { id: uid('call'), tableId, type, status: 'open' as const, createdAt: Date.now() }
  await db.calls.put(call)
  return call
}

export async function resolveCall(callId: string) {
  await db.calls.update(callId, { status: 'done', doneAt: Date.now() })
}

/* ---------- menu ---------- */
export async function saveItem(item: Partial<MenuItem> & { id?: string }) {
  const id = item.id ?? uid('it')
  const existing = item.id ? await db.items.get(item.id) : undefined
  const next: MenuItem = {
    id,
    categoryId: item.categoryId ?? existing?.categoryId ?? 'cat-main',
    nameAr: item.nameAr ?? existing?.nameAr ?? '',
    nameEn: item.nameEn ?? existing?.nameEn ?? '',
    descAr: item.descAr ?? existing?.descAr ?? '',
    descEn: item.descEn ?? existing?.descEn ?? '',
    price: Number(item.price ?? existing?.price ?? 0),
    available: item.available ?? existing?.available ?? 1,
    popular: item.popular ?? existing?.popular ?? 0,
    prep: Number(item.prep ?? existing?.prep ?? 10)
  }
  await db.items.put(next)
  return next
}

export async function deleteItem(id: string) {
  await db.items.delete(id)
}

export async function toggleAvailable(id: string) {
  const it = await db.items.get(id)
  if (it) await db.items.update(id, { available: it.available ? 0 : 1 })
}

export async function saveCategory(cat: Partial<Category> & { id?: string }) {
  const id = cat.id ?? uid('cat')
  const existing = cat.id ? await db.categories.get(cat.id) : undefined
  const all = await db.categories.toArray()
  const next: Category = {
    id,
    nameAr: cat.nameAr ?? existing?.nameAr ?? '',
    nameEn: cat.nameEn ?? existing?.nameEn ?? '',
    sort: cat.sort ?? existing?.sort ?? all.length + 1,
    active: cat.active ?? existing?.active ?? 1
  }
  await db.categories.put(next)
  return next
}

export async function deleteCategory(id: string) {
  await db.transaction('rw', db.categories, db.items, async () => {
    await db.categories.delete(id)
    await db.items.where('categoryId').equals(id).delete()
  })
}

/* ---------- tables ---------- */
export async function saveTable(t: Partial<RTable> & { id?: string }) {
  const id = t.id ?? uid('tbl')
  const existing = t.id ? await db.dining.get(t.id) : undefined
  const all = await db.dining.toArray()
  const num = all.length + 1
  const next: RTable = {
    id,
    label: t.label ?? existing?.label ?? `T-${String(num).padStart(2, '0')}`,
    zoneAr: t.zoneAr ?? existing?.zoneAr ?? 'الصالة',
    zoneEn: t.zoneEn ?? existing?.zoneEn ?? 'Main hall',
    seats: Number(t.seats ?? existing?.seats ?? 4),
    token: t.token ?? existing?.token ?? uid('tok'),
    status: existing?.status ?? 'free'
  }
  await db.dining.put(next)
  return next
}

export async function deleteTable(id: string) {
  await db.transaction('rw', db.dining, db.orders, async () => {
    await db.dining.delete(id)
    const open = await db.orders.where('tableId').equals(id).toArray()
    for (const o of open) if (o.status !== 'closed') await db.orders.update(o.id, { status: 'closed', closedAt: Date.now() })
  })
}

export async function rotateToken(id: string) {
  await db.dining.update(id, { token: uid('tok') })
}

export async function saveSettings(patch: Partial<Settings>) {
  const cur = await getSettings()
  await db.settings.put({ ...cur, ...patch, id: 'app' })
}

export async function resetDemoData() {
  await db.delete()
  location.reload()
}
