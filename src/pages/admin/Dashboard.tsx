import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db, DEFAULT_SETTINGS } from '../../db/db'
import { closeTable, resolveCall, setOrderStatus } from '../../db/repo'
import { buildReport } from '../../lib/report'
import { clock, dayKey, money, num } from '../../lib/format'
import { useLang } from '../../lib/i18n'
import { Empty, StatusBadge } from '../../components/ui'
import type { OrderStatus } from '../../db/types'

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { new: 'preparing', preparing: 'ready', ready: 'served' }
const NEXT_AR: Partial<Record<OrderStatus, string>> = { new: 'ابدأ التحضير', preparing: 'جاهز', ready: 'اتقدّم' }
const NEXT_EN: Partial<Record<OrderStatus, string>> = { new: 'Start', preparing: 'Ready', ready: 'Served' }

export default function Dashboard() {
  const { t, lang } = useLang()
  const [tick, setTick] = useState(0)
  const orders = useLiveQuery(() => db.orders.toArray(), [tick])
  const tables = useLiveQuery(() => db.dining.toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const calls = useLiveQuery(() => db.calls.filter((c) => c.status === 'open').toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])

  const s = settings ?? DEFAULT_SETTINGS
  const today = dayKey(Date.now())
  const report = useMemo(
    () => buildReport(today, orders ?? [], items ?? [], categories ?? [], tables ?? []),
    [orders, items, categories, tables, today]
  )
  const open = (orders ?? []).filter((o) => o.status !== 'closed').sort((a, b) => a.createdAt - b.createdAt)
  const occupied = (tables ?? []).filter((x) => x.status === 'occupied').length
  const label = (id: string) => (tables ?? []).find((x) => x.id === id)?.label ?? '—'
  const topToday = report.topItems.slice(0, 5)
  const maxTop = Math.max(1, ...topToday.map((x) => x.qty))

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('لوحة اليوم', 'Today')}</h1>
          <p>
            {new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} ·{' '}
            {t('البيانات بتتحدّث لحظيًا', 'Live data')}
          </p>
        </div>
        <div className="row wrap">
          <Link className="btn btn-sm" to="/admin/reports">
            {t('تقرير اليوم', "Today's report")}
          </Link>
          <Link className="btn btn-sm btn-ink" to="/kitchen">
            {t('شاشة المطبخ', 'Kitchen')}
          </Link>
        </div>
      </div>

      <div className="stats">
        <div className="stat accent">
          <div className="k">{t('مبيعات اليوم', "Today's sales")}</div>
          <div className="v mono">{money(report.revenue, s.symbol)}</div>
          <div className="s">
            {report.tickets} {t('تذكرة مقفولة', 'closed tickets')}
          </div>
        </div>
        <div className="stat">
          <div className="k">{t('طلبات مفتوحة', 'Open tickets')}</div>
          <div className="v mono">{num(open.length)}</div>
          <div className="s">{t('في الصالة والمطبخ', 'across the floor')}</div>
        </div>
        <div className="stat">
          <div className="k">{t('متوسط الفاتورة', 'Average ticket')}</div>
          <div className="v mono">{money(report.avg, s.symbol)}</div>
          <div className="s">
            {report.guests} {t('ضيف اليوم', 'guests today')}
          </div>
        </div>
        <div className="stat">
          <div className="k">{t('طاولات مشغولة', 'Tables in use')}</div>
          <div className="v mono">
            {occupied}/{tables?.length ?? 0}
          </div>
          <div className="s">{(calls ?? []).length} {t('نداء مفتوح', 'open calls')}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head">
            <h2>{t('الطلبات الحيّة', 'Live tickets')}</h2>
            <Link className="btn btn-sm btn-ghost" to="/admin/orders">
              {t('الكل', 'All')}
            </Link>
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            {open.length === 0 ? (
              <div style={{ padding: 16 }}>
                <Empty>{t('مفيش طلبات مفتوحة دلوقتي. جرّب تطلب من صفحة العميل.', 'No open tickets right now. Try ordering from the guest page.')}</Empty>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('التذكرة', 'Ticket')}</th>
                    <th>{t('الطاولة', 'Table')}</th>
                    <th>{t('الوقت', 'Time')}</th>
                    <th>{t('الإجمالي', 'Total')}</th>
                    <th>{t('الحالة', 'Status')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {open.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <b>{o.code}</b>
                        <div className="tiny muted">
                          {o.lines.length} {t('أصناف', 'items')}
                        </div>
                      </td>
                      <td>{label(o.tableId)}</td>
                      <td className="mono">{clock(o.createdAt)}</td>
                      <td className="mono">{money(o.total, s.symbol)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td>
                        <div className="tbl-actions">
                          {NEXT[o.status] && (
                            <button className="btn btn-sm" onClick={() => setOrderStatus(o.id, NEXT[o.status]!)}>
                              {lang === 'ar' ? NEXT_AR[o.status] : NEXT_EN[o.status]}
                            </button>
                          )}
                          <button className="btn btn-sm btn-primary" onClick={() => closeTable(o.tableId)}>
                            {t('تحصيل', 'Charge')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head">
              <h2>{t('نداءات الطاولات', 'Table calls')}</h2>
              <span className="badge">{(calls ?? []).length}</span>
            </div>
            <div className="panel-body">
              {(calls ?? []).length === 0 ? (
                <Empty>{t('مفيش نداءات', 'No calls')}</Empty>
              ) : (
                <div className="col" style={{ gap: 8 }}>
                  {(calls ?? []).map((c) => (
                    <div key={c.id} className="row-between" style={{ border: '1.5px solid var(--line-2)', borderRadius: 10, padding: '9px 11px' }}>
                      <div>
                        <b>{label(c.tableId)}</b>
                        <div className="tiny muted">
                          {c.type === 'waiter' ? t('عايز ويتر', 'Wants a waiter') : t('طلب الحساب', 'Asked for the bill')} · {clock(c.createdAt)}
                        </div>
                      </div>
                      <button className="btn btn-sm" onClick={() => resolveCall(c.id)}>
                        {t('تم', 'Done')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>{t('الأكثر طلبًا اليوم', 'Top sellers today')}</h2>
            </div>
            <div className="panel-body">
              {topToday.length === 0 ? (
                <Empty>{t('لسه مفيش مبيعات', 'No sales yet')}</Empty>
              ) : (
                topToday.map((it) => (
                  <div className="bar-row" key={it.id}>
                    <span className="lab" style={{ width: 110 }}>
                      {lang === 'ar' ? it.ar : it.en}
                    </span>
                    <div className="track">
                      <div className="fill" style={{ width: `${(it.qty / maxTop) * 100}%` }} />
                    </div>
                    <span className="val">{it.qty}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <h2>{t('تذاكر مقفولة النهارده', 'Closed today')}</h2>
          <span className="badge">{report.tickets}</span>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {report.closed.length === 0 ? (
            <div style={{ padding: 16 }}>
              <Empty>{t('لسه مفيش تذاكر مقفولة', 'No closed tickets yet')}</Empty>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('التذكرة', 'Ticket')}</th>
                  <th>{t('الطاولة', 'Table')}</th>
                  <th>{t('أفراد', 'Guests')}</th>
                  <th>{t('اتقفلت', 'Closed')}</th>
                  <th>{t('الإجمالي', 'Total')}</th>
                </tr>
              </thead>
              <tbody>
                {report.closed
                  .slice()
                  .sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0))
                  .slice(0, 8)
                  .map((o) => (
                    <tr key={o.id}>
                      <td>
                        <b>{o.code}</b>
                      </td>
                      <td>{label(o.tableId)}</td>
                      <td className="mono">{o.guests}</td>
                      <td className="mono">{clock(o.closedAt ?? o.createdAt)}</td>
                      <td className="mono">{money(o.total, s.symbol)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
