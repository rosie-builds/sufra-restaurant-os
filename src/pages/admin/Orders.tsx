import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, DEFAULT_SETTINGS } from '../../db/db'
import { closeTable, setOrderStatus } from '../../db/repo'
import { clock, dayKey, money } from '../../lib/format'
import { useLang } from '../../lib/i18n'
import { Empty, StatusBadge } from '../../components/ui'
import type { OrderStatus } from '../../db/types'

const FILTERS: Array<{ k: string; ar: string; en: string }> = [
  { k: 'open', ar: 'مفتوحة', en: 'Open' },
  { k: 'today', ar: 'مقفولة النهارده', en: 'Closed today' },
  { k: 'all', ar: 'كل الطلبات', en: 'All' }
]

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { new: 'preparing', preparing: 'ready', ready: 'served' }

export default function Orders() {
  const { t, lang } = useLang()
  const [filter, setFilter] = useState('open')
  const [expanded, setExpanded] = useState<string | null>(null)
  const orders = useLiveQuery(() => db.orders.toArray(), [])
  const tables = useLiveQuery(() => db.dining.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])
  const s = settings ?? DEFAULT_SETTINGS
  const today = dayKey(Date.now())

  const list = useMemo(() => {
    const all = (orders ?? []).slice().sort((a, b) => b.createdAt - a.createdAt)
    if (filter === 'open') return all.filter((o) => o.status !== 'closed')
    if (filter === 'today') return all.filter((o) => o.status === 'closed' && dayKey(o.closedAt ?? o.createdAt) === today)
    return all
  }, [orders, filter, today])

  const label = (id: string) => (tables ?? []).find((x) => x.id === id)?.label ?? '—'
  const total = list.reduce((a, o) => a + o.total, 0)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('الطلبات', 'Orders')}</h1>
          <p>
            {list.length} {t('تذكرة', 'tickets')} · {money(total, s.symbol)}
          </p>
        </div>
        <div className="seg">
          {FILTERS.map((f) => (
            <button key={f.k} aria-pressed={filter === f.k} onClick={() => setFilter(f.k)}>
              {lang === 'ar' ? f.ar : f.en}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-body" style={{ padding: 0 }}>
          {list.length === 0 ? (
            <div style={{ padding: 18 }}>
              <Empty>{t('مفيش طلبات في الفلتر ده', 'No tickets in this filter')}</Empty>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('التذكرة', 'Ticket')}</th>
                  <th>{t('الطاولة', 'Table')}</th>
                  <th>{t('أفراد', 'Guests')}</th>
                  <th>{t('الوقت', 'Time')}</th>
                  <th>{t('أصناف', 'Items')}</th>
                  <th>{t('الإجمالي', 'Total')}</th>
                  <th>{t('الحالة', 'Status')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <>
                    <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => setExpanded(expanded === o.id ? null : o.id)}>
                      <td>
                        <b>{o.code}</b>
                      </td>
                      <td>{label(o.tableId)}</td>
                      <td className="mono">{o.guests}</td>
                      <td className="mono">
                        {clock(o.createdAt)}
                        {o.closedAt ? <span className="tiny muted"> → {clock(o.closedAt)}</span> : null}
                      </td>
                      <td className="mono">{o.lines.reduce((a, l) => a + l.qty, 0)}</td>
                      <td className="mono">
                        <b>{money(o.total, s.symbol)}</b>
                      </td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="tbl-actions">
                          {NEXT[o.status] && (
                            <button className="btn btn-sm" onClick={() => setOrderStatus(o.id, NEXT[o.status]!)}>
                              {o.status === 'new' ? t('تحضير', 'Start') : o.status === 'preparing' ? t('جاهز', 'Ready') : t('تقديم', 'Serve')}
                            </button>
                          )}
                          {o.status !== 'closed' && (
                            <button className="btn btn-sm btn-primary" onClick={() => closeTable(o.tableId)}>
                              {t('تحصيل', 'Charge')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expanded === o.id && (
                      <tr key={o.id + '-d'}>
                        <td colSpan={8} style={{ background: 'rgba(20,32,26,.03)' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
                            <div>
                              <div className="eyebrow" style={{ marginBottom: 6 }}>
                                {t('تفاصيل التذكرة', 'Ticket lines')}
                              </div>
                              {o.lines.map((l) => (
                                <div className="row-between sm" key={l.itemId}>
                                  <span>
                                    {l.qty}× {lang === 'ar' ? l.nameAr : l.nameEn}
                                  </span>
                                  <span className="mono">{money(l.price * l.qty, s.symbol)}</span>
                                </div>
                              ))}
                              {o.note ? <div className="tiny" style={{ marginTop: 6 }}>📝 {o.note}</div> : null}
                            </div>
                            <div>
                              <div className="cart-total-row">
                                <span>{t('المجموع', 'Subtotal')}</span>
                                <span className="mono">{money(o.subtotal, s.symbol)}</span>
                              </div>
                              <div className="cart-total-row">
                                <span>{t('ضريبة', 'VAT')}</span>
                                <span className="mono">{money(o.tax, s.symbol)}</span>
                              </div>
                              <div className="cart-total-row">
                                <span>{t('خدمة', 'Service')}</span>
                                <span className="mono">{money(o.service, s.symbol)}</span>
                              </div>
                              <div className="cart-total-row grand">
                                <span>{t('الإجمالي', 'Total')}</span>
                                <span className="mono">{money(o.total, s.symbol)}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
