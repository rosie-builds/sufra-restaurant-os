import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../db/db'
import { setOrderStatus } from '../db/repo'
import type { Order, OrderStatus } from '../db/types'
import { elapsed, clock } from '../lib/format'
import { LangToggle, useLang } from '../lib/i18n'
import { Logo } from '../components/ui'

const COLUMNS: Array<{ key: OrderStatus; ar: string; en: string; next?: OrderStatus; ctaAr?: string; ctaEn?: string }> = [
  { key: 'new', ar: 'جديد', en: 'New', next: 'preparing', ctaAr: 'ابدأ التحضير', ctaEn: 'Start' },
  { key: 'preparing', ar: 'بيتحضّر', en: 'Preparing', next: 'ready', ctaAr: 'جاهز', ctaEn: 'Ready' },
  { key: 'ready', ar: 'جاهز للتقديم', en: 'Ready', next: 'served', ctaAr: 'تم التقديم', ctaEn: 'Served' }
]

function Ticket({ order, tableLabel, onNext, cta, now }: { order: Order; tableLabel: string; onNext: () => void; cta: string; now: number }) {
  const { t, lang } = useLang()
  const late = now - order.createdAt > 12 * 60000
  return (
    <div className="ticket">
      <div className="ticket-perf" />
      <div className="ticket-body">
        <div className="ticket-top">
          <div className="row" style={{ gap: 7 }}>
            <span className="ticket-code">{order.code}</span>
            <span className="ticket-table">{tableLabel}</span>
          </div>
          <span className={`ticket-timer ${late ? 'late' : ''}`}>{elapsed(order.createdAt, now)}</span>
        </div>
        <div className="tiny muted" style={{ marginBottom: 4 }}>
          {clock(order.createdAt)} · {order.guests} {t('أفراد', 'guests')}
        </div>
        <ul className="ticket-items">
          {order.lines.map((l) => (
            <li key={l.itemId}>
              <span className="q">{l.qty}×</span>
              <span className="grow">{lang === 'ar' ? l.nameAr : l.nameEn}</span>
            </li>
          ))}
        </ul>
        {order.note ? <div className="ticket-note">📝 {order.note}</div> : null}
        <div className="ticket-actions">
          <button className="btn btn-ink btn-sm" onClick={onNext}>
            {cta}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Kitchen() {
  const { t, lang } = useLang()
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const orders = useLiveQuery(
    () => db.orders.where('status').anyOf(['new', 'preparing', 'ready']).toArray(),
    []
  )
  const tables = useLiveQuery(() => db.dining.toArray(), [])

  const byStatus = (s: OrderStatus) => (orders ?? []).filter((o) => o.status === s).sort((a, b) => a.createdAt - b.createdAt)
  const label = (tableId: string) => (tables ?? []).find((x) => x.id === tableId)?.label ?? '—'
  const total = (orders ?? []).length

  return (
    <div className="kds">
      <div className="kds-head">
        <div className="row" style={{ gap: 12 }}>
          <Logo light size={34} />
          <div>
            <h1>{t('شاشة المطبخ', 'Kitchen display')}</h1>
            <div className="kds-clock">
              {t('شغّال الآن', 'Live')} · {total} {t('تذكرة', 'tickets')}
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <span className="kds-clock mono">{new Date(now).toLocaleTimeString('en-GB')}</span>
          <Link to="/admin" className="btn btn-sm" style={{ background: 'transparent', color: 'var(--ivory)', borderColor: 'rgba(246,239,227,.4)', boxShadow: 'none' }}>
            {t('الإدارة', 'Admin')}
          </Link>
          <LangToggle light />
        </div>
      </div>

      <div className="kds-cols">
        {COLUMNS.map((col) => {
          const list = byStatus(col.key)
          return (
            <div className="kds-col" key={col.key}>
              <div className="kds-col-head">
                <h2>{lang === 'ar' ? col.ar : col.en}</h2>
                <span className="kds-count">{list.length}</span>
              </div>
              {list.length === 0 && <div className="kds-empty">{t('مفيش تذاكر هنا', 'No tickets here')}</div>}
              {list.map((o) => (
                <Ticket
                  key={o.id}
                  order={o}
                  tableLabel={label(o.tableId)}
                  now={now}
                  cta={lang === 'ar' ? col.ctaAr! : col.ctaEn!}
                  onNext={() => col.next && setOrderStatus(o.id, col.next)}
                />
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
