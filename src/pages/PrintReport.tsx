import { useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router-dom'
import { db, DEFAULT_SETTINGS } from '../db/db'
import { buildReport } from '../lib/report'
import { dayKey, dayLabel, hourLabel, money } from '../lib/format'

export default function PrintReport() {
  const [params] = useSearchParams()
  const date = params.get('date') ?? dayKey(Date.now())
  const orders = useLiveQuery(() => db.orders.toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const tables = useLiveQuery(() => db.dining.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])

  const ready = !!(orders && items && categories && tables && settings)
  const s = settings ?? DEFAULT_SETTINGS
  const report = useMemo(
    () => buildReport(date, orders ?? [], items ?? [], categories ?? [], tables ?? []),
    [date, orders, items, categories, tables]
  )

  useEffect(() => {
    if (!ready) return
    const id = window.setTimeout(() => window.print(), 700)
    return () => window.clearTimeout(id)
  }, [ready])

  if (!ready) return <div className="print-sheet">…</div>

  return (
    <div className="print-sheet" dir="rtl">
      <div className="ph">
        <div>
          <h1 style={{ margin: 0 }}>{s.nameAr}</h1>
          <div style={{ fontSize: 12, color: '#555' }}>{s.taglineAr} · {s.addressAr} · {s.phone}</div>
        </div>
        <div style={{ textAlign: 'left', fontSize: 12 }}>
          <div style={{ fontWeight: 700 }}>تقرير المبيعات اليومي</div>
          <div>{dayLabel(date, 'ar')}</div>
        </div>
      </div>

      <table>
        <tbody>
          <tr>
            <td>إجمالي المبيعات</td>
            <td style={{ fontWeight: 700 }}>{money(report.revenue, s.symbol)}</td>
            <td>عدد التذاكر</td>
            <td>{report.tickets}</td>
            <td>متوسط الفاتورة</td>
            <td>{money(report.avg, s.symbol)}</td>
          </tr>
          <tr>
            <td>المجموع قبل الضريبة</td>
            <td>{money(report.subtotal, s.symbol)}</td>
            <td>الضريبة</td>
            <td>{money(report.tax, s.symbol)}</td>
            <td>الخدمة</td>
            <td>{money(report.service, s.symbol)}</td>
          </tr>
          <tr>
            <td>عدد الضيوف</td>
            <td>{report.guests}</td>
            <td>أصناف مباعة</td>
            <td>{report.items}</td>
            <td>طاولات خدمت</td>
            <td>{report.byTable.length}</td>
          </tr>
        </tbody>
      </table>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>المبيعات بالساعة</h2>
      <table>
        <thead>
          <tr>
            <th>الساعة</th>
            <th>الإيراد</th>
            <th>الساعة</th>
            <th>الإيراد</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = report.byHour[8 + i]
            const b = report.byHour[14 + i]
            return (
              <tr key={i}>
                <td>{hourLabel(a.h)}</td>
                <td>{a.total ? money(a.total, s.symbol) : '—'}</td>
                <td>{hourLabel(b.h)}</td>
                <td>{b.total ? money(b.total, s.symbol) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>الأصناف الأكثر مبيعًا</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>الصنف</th>
            <th>الكمية</th>
            <th>الإيراد</th>
          </tr>
        </thead>
        <tbody>
          {report.topItems.map((it, i) => (
            <tr key={it.id}>
              <td>{i + 1}</td>
              <td>{it.ar}</td>
              <td>{it.qty}</td>
              <td>{money(it.total, s.symbol)}</td>
            </tr>
          ))}
          {report.topItems.length === 0 && (
            <tr>
              <td colSpan={4}>لا مبيعات في هذا اليوم</td>
            </tr>
          )}
        </tbody>
      </table>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>حسب القسم</h2>
      <table>
        <thead>
          <tr>
            <th>القسم</th>
            <th>الكمية</th>
            <th>الإيراد</th>
          </tr>
        </thead>
        <tbody>
          {report.byCategory.map((c) => (
            <tr key={c.id}>
              <td>{c.ar}</td>
              <td>{c.qty}</td>
              <td>{money(c.total, s.symbol)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 22, fontSize: 11, color: '#666', borderTop: '1px solid #999', paddingTop: 8, display: 'flex', justifyContent: 'space-between' }}>
        <span>سُفرة — نظام مطعم</span>
        <span>طُبع في {new Date().toLocaleString('ar-EG')}</span>
      </div>

      <div className="no-print" style={{ marginTop: 20, display: 'flex', gap: 8 }}>
        <button onClick={() => window.print()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #111', background: '#14201A', color: '#fff' }}>
          طباعة / حفظ PDF
        </button>
      </div>
    </div>
  )
}
