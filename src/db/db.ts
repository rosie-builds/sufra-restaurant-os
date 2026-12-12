import Dexie, { type Table } from 'dexie'
import type { Category, MenuItem, Order, RTable, Settings, WaiterCall } from './types'

export class SufraDB extends Dexie {
  categories!: Table<Category, string>
  items!: Table<MenuItem, string>
  dining!: Table<RTable, string>
  orders!: Table<Order, string>
  calls!: Table<WaiterCall, string>
  settings!: Table<Settings, string>

  constructor() {
    super('sufra')
    this.version(1).stores({
      categories: 'id, sort',
      items: 'id, categoryId, available',
      dining: 'id, token, status',
      orders: 'id, tableId, status, createdAt, closedAt',
      calls: 'id, tableId, status, createdAt',
      settings: 'id'
    })
  }
}

export const db = new SufraDB()

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  nameAr: 'سُفرة',
  nameEn: 'Sufra',
  taglineAr: 'مطبخ مصري معاصر · طلبات بالـ QR',
  taglineEn: 'Modern Egyptian kitchen · QR ordering',
  phone: '+20 100 000 0000',
  addressAr: '٧ شارع البحر، المنصورة',
  addressEn: '7 El Bahr St, Mansoura',
  currency: 'EGP',
  symbol: 'ج.م',
  taxRate: 0.14,
  serviceRate: 0.1,
  openHour: 11,
  closeHour: 23
}
