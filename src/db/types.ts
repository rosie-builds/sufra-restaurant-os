export type OrderStatus = 'new' | 'preparing' | 'ready' | 'served' | 'closed'
export type TableStatus = 'free' | 'occupied'
export type CallType = 'waiter' | 'bill'

export interface Category {
  id: string
  nameAr: string
  nameEn: string
  sort: number
  active: number
}

export interface MenuItem {
  id: string
  categoryId: string
  nameAr: string
  nameEn: string
  descAr: string
  descEn: string
  price: number
  available: number
  popular: number
  prep: number
}

export interface RTable {
  id: string
  label: string
  zoneAr: string
  zoneEn: string
  seats: number
  token: string
  status: TableStatus
}

export interface OrderLine {
  itemId: string
  nameAr: string
  nameEn: string
  price: number
  qty: number
  note?: string
}

export interface Order {
  id: string
  code: string
  tableId: string
  guests: number
  lines: OrderLine[]
  status: OrderStatus
  note: string
  subtotal: number
  tax: number
  service: number
  total: number
  createdAt: number
  updatedAt: number
  closedAt?: number
}

export interface WaiterCall {
  id: string
  tableId: string
  type: CallType
  status: 'open' | 'done'
  createdAt: number
  doneAt?: number
}

export interface Settings {
  id: 'app'
  nameAr: string
  nameEn: string
  taglineAr: string
  taglineEn: string
  phone: string
  addressAr: string
  addressEn: string
  currency: string
  symbol: string
  taxRate: number
  serviceRate: number
  openHour: number
  closeHour: number
}
