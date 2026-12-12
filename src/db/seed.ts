import { db, DEFAULT_SETTINGS } from './db'
import type { Category, MenuItem, Order, OrderLine, RTable } from './types'

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATEGORIES: Category[] = [
  { id: 'cat-mezze', nameAr: 'مقبلات', nameEn: 'Mezze', sort: 1, active: 1 },
  { id: 'cat-grill', nameAr: 'مشويات', nameEn: 'Grills', sort: 2, active: 1 },
  { id: 'cat-main', nameAr: 'أطباق رئيسية', nameEn: 'Mains', sort: 3, active: 1 },
  { id: 'cat-sweet', nameAr: 'حلويات', nameEn: 'Desserts', sort: 4, active: 1 },
  { id: 'cat-drink', nameAr: 'مشروبات', nameEn: 'Drinks', sort: 5, active: 1 },
  { id: 'cat-coffee', nameAr: 'قهوة وشاي', nameEn: 'Coffee & Tea', sort: 6, active: 1 }
]

const ITEMS: MenuItem[] = [
  ['it-tahini', 'cat-mezze', 'طحينة', 'Tahini', 'طحينة سمسم بلدي مع زيت زيتون', 'Stone-ground sesame with olive oil', 35, 1, 0, 5],
  ['it-baba', 'cat-mezze', 'بابا غنوج', 'Baba Ghanoush', 'باذنجان مشوي على الفحم', 'Charcoal-roasted aubergine', 40, 1, 1, 7],
  ['it-hummus', 'cat-mezze', 'حمص باللحمة', 'Hummus & Beef', 'حمص ناعم مع لحمة مفرومة وصنوبر', 'Smooth hummus, minced beef, pine nuts', 75, 1, 1, 10],
  ['it-waraq', 'cat-mezze', 'ورق عنب', 'Stuffed Vine Leaves', '٨ قطع، زيت وليمون', '8 pieces, oil and lemon', 65, 1, 0, 12],
  ['it-salata', 'cat-mezze', 'سلطة بلدي', 'Baladi Salad', 'طماطم، خيار، بصل، نعناع', 'Tomato, cucumber, onion, mint', 30, 1, 0, 4],
  ['it-mokhalel', 'cat-mezze', 'مخللات', 'Pickles', 'تشكيلة مخللات البيت', 'House pickle selection', 20, 1, 0, 2],

  ['it-kebab', 'cat-grill', 'كباب', 'Kebab', 'ربع كيلو كباب ضاني على الفحم', '250g charcoal lamb kebab', 220, 1, 1, 18],
  ['it-kofta', 'cat-grill', 'كفتة', 'Kofta', 'كفتة مشوية مع طحينة', 'Grilled kofta with tahini', 180, 1, 1, 16],
  ['it-shish', 'cat-grill', 'شيش طاووق', 'Shish Tawook', 'صدور دجاج متبلة بالزبادي', 'Yoghurt-marinated chicken', 190, 1, 0, 16],
  ['it-riyash', 'cat-grill', 'ريش ضاني', 'Lamb Chops', '٤ قطع ريش مع خضار مشوي', '4 chops with grilled veg', 320, 1, 0, 22],
  ['it-hamam', 'cat-grill', 'حمام مشوي', 'Roast Pigeon', 'حمام محشي فريك', 'Stuffed with freekeh', 240, 1, 0, 25],
  ['it-mix', 'cat-grill', 'مشاوي مشكلة', 'Mixed Grill', 'كباب، كفتة، شيش طاووق', 'Kebab, kofta, shish tawook', 420, 1, 1, 24],

  ['it-molokhia', 'cat-main', 'ملوخية بالدجاج', 'Molokhia & Chicken', 'ملوخية بالمرق مع رز', 'Molokhia broth with rice', 150, 1, 1, 15],
  ['it-koshary', 'cat-main', 'كشري', 'Koshary', 'طبق كشري كامل بالتقلية', 'Full koshary with fried onion', 85, 1, 0, 8],
  ['it-fatta', 'cat-main', 'فتة لحمة', 'Beef Fatta', 'رز، خبز محمص، لحمة ومرق', 'Rice, crisp bread, beef, broth', 175, 0, 0, 18],
  ['it-mahshi', 'cat-main', 'محشي', 'Mahshi', 'كوسة وورق عنب، ٦ قطع', 'Courgette and vine leaves, 6 pieces', 120, 1, 0, 20],
  ['it-rozz', 'cat-main', 'رز معمر', 'Roz Moammar', 'رز باللبن في الطاجن', 'Baked rice with milk', 95, 1, 0, 14],

  ['it-ommali', 'cat-sweet', 'أم علي', 'Om Ali', 'بالمكسرات والقشطة', 'With nuts and cream', 85, 1, 1, 10],
  ['it-rozb', 'cat-sweet', 'رز بلبن', 'Rice Pudding', 'بالقرفة', 'With cinnamon', 45, 1, 0, 5],
  ['it-basbousa', 'cat-sweet', 'بسبوسة', 'Basbousa', 'بالسمن البلدي', 'With ghee', 50, 1, 0, 6],
  ['it-konafa', 'cat-sweet', 'كنافة', 'Konafa', 'كنافة بالكريمة', 'Cream konafa', 75, 1, 0, 9],

  ['it-mango', 'cat-drink', 'عصير مانجو', 'Mango Juice', 'مانجو طازة', 'Fresh mango', 55, 1, 1, 4],
  ['it-lemon', 'cat-drink', 'ليمون بالنعناع', 'Lemon & Mint', 'طازج', 'Fresh', 35, 1, 0, 3],
  ['it-tamar', 'cat-drink', 'تمر هندي', 'Tamarind', 'بارد', 'Chilled', 30, 1, 0, 3],
  ['it-water', 'cat-drink', 'مياه معدنية', 'Water', '٦٠٠ مل', '600ml', 15, 1, 0, 1],
  ['it-soda', 'cat-drink', 'بيبسي', 'Pepsi', 'علبة', 'Can', 25, 1, 0, 1],

  ['it-turkish', 'cat-coffee', 'قهوة تركي', 'Turkish Coffee', 'مظبوط أو سادة', 'Sweet or plain', 30, 1, 0, 4],
  ['it-espresso', 'cat-coffee', 'إسبريسو', 'Espresso', 'دبل شوت', 'Double shot', 40, 1, 0, 3],
  ['it-tea', 'cat-coffee', 'شاي', 'Tea', 'بالنعناع', 'With mint', 20, 1, 0, 3],
  ['it-french', 'cat-coffee', 'قهوة فرنساوي', 'French Coffee', 'بالحليب', 'With milk', 35, 1, 0, 5]
].map((r) => ({
  id: r[0] as string,
  categoryId: r[1] as string,
  nameAr: r[2] as string,
  nameEn: r[3] as string,
  descAr: r[4] as string,
  descEn: r[5] as string,
  price: r[6] as number,
  available: r[7] as number,
  popular: r[8] as number,
  prep: r[9] as number
}))

const ZONES = [
  { zoneAr: 'الصالة', zoneEn: 'Main hall' },
  { zoneAr: 'التراس', zoneEn: 'Terrace' },
  { zoneAr: 'الركن الهادئ', zoneEn: 'Quiet corner' }
]

export function makeTables(): RTable[] {
  const out: RTable[] = []
  for (let i = 1; i <= 12; i++) {
    const n = String(i).padStart(2, '0')
    const zone = i <= 6 ? ZONES[0] : i <= 10 ? ZONES[1] : ZONES[2]
    out.push({
      id: `tbl-${n}`,
      label: `T-${n}`,
      zoneAr: zone.zoneAr,
      zoneEn: zone.zoneEn,
      seats: i % 3 === 0 ? 6 : i % 2 === 0 ? 4 : 2,
      token: `sufra-t${n}`,
      status: 'free'
    })
  }
  return out
}

function pick(rand: () => number, arr: MenuItem[], n: number) {
  const pool = [...arr]
  const out: MenuItem[] = []
  for (let i = 0; i < n && pool.length; i++) {
    out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])
  }
  return out
}

function buildOrder(
  rand: () => number,
  seq: number,
  at: number,
  tableId: string,
  status: Order['status'],
  closed: boolean
): Order {
  const mains = ITEMS.filter((i) => i.categoryId === 'cat-grill' || i.categoryId === 'cat-main')
  const sides = ITEMS.filter((i) => i.categoryId === 'cat-mezze')
  const drinks = ITEMS.filter((i) => i.categoryId === 'cat-drink' || i.categoryId === 'cat-coffee')
  const sweets = ITEMS.filter((i) => i.categoryId === 'cat-sweet')
  const chosen = [...pick(rand, sides, 1 + Math.floor(rand() * 2)), ...pick(rand, mains, 1 + Math.floor(rand() * 2))]
  if (rand() > 0.6) chosen.push(...pick(rand, sweets, 1))
  chosen.push(...pick(rand, drinks, 1 + Math.floor(rand() * 2)))
  const lines: OrderLine[] = chosen.map((it) => ({
    itemId: it.id,
    nameAr: it.nameAr,
    nameEn: it.nameEn,
    price: it.price,
    qty: 1 + Math.floor(rand() * 2)
  }))
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const tax = Math.round(subtotal * DEFAULT_SETTINGS.taxRate * 100) / 100
  const service = Math.round(subtotal * DEFAULT_SETTINGS.serviceRate * 100) / 100
  return {
    id: `ord-seed-${seq}`,
    code: `#${1000 + seq}`,
    tableId,
    guests: 2 + Math.floor(rand() * 4),
    lines,
    status,
    note: '',
    subtotal,
    tax,
    service,
    total: Math.round((subtotal + tax + service) * 100) / 100,
    createdAt: at,
    updatedAt: at + 1000 * 60 * 25,
    closedAt: closed ? at + 1000 * 60 * (35 + Math.floor(rand() * 40)) : undefined
  }
}

export async function seedDatabase(force = false) {
  const count = await db.items.count()
  if (count > 0 && !force) return
  if (force) {
    await Promise.all([db.categories.clear(), db.items.clear(), db.dining.clear(), db.orders.clear(), db.calls.clear()])
  }

  const rand = mulberry32(20261212)
  const tables = makeTables()

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterdayStart = todayStart - 86400000

  const orders: Order[] = []
  let seq = 1

  // yesterday: full service day 13:00 -> 22:30
  for (let i = 0; i < 18; i++) {
    const at = yesterdayStart + (13 * 60 + Math.floor(rand() * 570)) * 60000
    orders.push(buildOrder(rand, seq++, at, tables[Math.floor(rand() * tables.length)].id, 'closed', true))
  }
  // today: from opening (or 3h ago, whichever is later) to 15 min ago
  const openAt = Math.max(todayStart + DEFAULT_SETTINGS.openHour * 3600000, now.getTime() - 5 * 3600000)
  const span = Math.max(now.getTime() - 15 * 60000 - openAt, 30 * 60000)
  const todayCount = 9
  for (let i = 0; i < todayCount; i++) {
    const at = openAt + Math.floor((span * (i + 0.5)) / todayCount)
    orders.push(buildOrder(rand, seq++, at, tables[Math.floor(rand() * tables.length)].id, 'closed', true))
  }

  // live orders for the demo
  const live1 = buildOrder(rand, seq++, now.getTime() - 9 * 60000, 'tbl-03', 'preparing', false)
  const live2 = buildOrder(rand, seq++, now.getTime() - 3 * 60000, 'tbl-07', 'new', false)
  const live3 = buildOrder(rand, seq++, now.getTime() - 16 * 60000, 'tbl-05', 'ready', false)
  orders.push(live1, live2, live3)

  tables.find((t) => t.id === 'tbl-03')!.status = 'occupied'
  tables.find((t) => t.id === 'tbl-07')!.status = 'occupied'
  tables.find((t) => t.id === 'tbl-05')!.status = 'occupied'

  await db.transaction('rw', db.categories, db.items, db.dining, async () => {
    await db.categories.bulkPut(CATEGORIES)
    await db.items.bulkPut(ITEMS)
    await db.dining.bulkPut(tables)
  })
  await db.transaction('rw', db.orders, db.calls, db.settings, async () => {
    await db.orders.bulkPut(orders)
    await db.settings.put(DEFAULT_SETTINGS)
    await db.calls.put({
      id: 'call-seed-1',
      tableId: 'tbl-05',
      type: 'bill',
      status: 'open',
      createdAt: now.getTime() - 2 * 60000
    })
  })
}
