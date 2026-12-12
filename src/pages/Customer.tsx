import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router-dom'
import { db, DEFAULT_SETTINGS } from '../db/db'
import { callStaff, sendOrder } from '../db/repo'
import type { Order } from '../db/types'
import { money, clock, elapsed } from '../lib/format'
import { LangToggle, useLang } from '../lib/i18n'
import { Logo, StatusBadge, Toast } from '../components/ui'

const STEPS: Array<{ k: Order['status']; ar: string; en: string }> = [
  { k: 'new', ar: 'اترسل', en: 'Sent' },
  { k: 'preparing', ar: 'بيتحضّر', en: 'Preparing' },
  { k: 'ready', ar: 'جاهز', en: 'Ready' },
  { k: 'served', ar: 'اتقدّم', en: 'Served' }
]

export default function Customer() {
  const { token } = useParams()
  const { t, lang } = useLang()
  const [cart, setCart] = useState<Record<string, number>>({})
  const [activeCat, setActiveCat] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'cart' | 'bill' | null>(null)
  const [note, setNote] = useState('')
  const [guests, setGuests] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const table = useLiveQuery(() => db.dining.filter((x) => x.token === token).first(), [token])
  const categories = useLiveQuery(() => db.categories.orderBy('sort').toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])
  const orders = useLiveQuery(
    async () => (table ? db.orders.where('tableId').equals(table.id).filter((o) => o.status !== 'closed').toArray() : []),
    [table?.id]
  )
  const calls = useLiveQuery(
    async () => (table ? db.calls.where('tableId').equals(table.id).filter((c) => c.status === 'open').toArray() : []),
    [table?.id]
  )

  const s = settings ?? DEFAULT_SETTINGS
  const symbol = s.symbol

  function flash(msg: string) {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2400)
  }

  const lines = useMemo(() => {
    if (!items) return []
    return Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([id, qty]) => {
        const it = items.find((i) => i.id === id)!
        return { itemId: id, nameAr: it.nameAr, nameEn: it.nameEn, price: it.price, qty }
      })
  }, [cart, items])

  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0)
  const tax = Math.round(subtotal * s.taxRate * 100) / 100
  const service = Math.round(subtotal * s.serviceRate * 100) / 100
  const total = Math.round((subtotal + tax + service) * 100) / 100
  const cartCount = lines.reduce((a, l) => a + l.qty, 0)

  const openOrders = orders ?? []
  const billTotal = openOrders.reduce((a, o) => a + o.total, 0)
  const billCallOpen = (calls ?? []).some((c) => c.type === 'bill')
  const waiterCallOpen = (calls ?? []).some((c) => c.type === 'waiter')

  function add(id: string, delta: number) {
    setCart((c) => {
      const next = { ...c }
      const v = (next[id] ?? 0) + delta
      if (v <= 0) delete next[id]
      else next[id] = v
      return next
    })
  }

  async function submit() {
    if (!table || !lines.length) return
    setSending(true)
    try {
      await sendOrder(table.id, guests ?? table.seats, lines, note.trim())
      setCart({})
      setNote('')
      setSheet(null)
      flash(t('تم إرسال الطلب للمطبخ ✓', 'Order sent to the kitchen ✓'))
    } finally {
      setSending(false)
    }
  }

  async function ping(type: 'waiter' | 'bill') {
    if (!table) return
    await callStaff(table.id, type)
    flash(type === 'waiter' ? t('الويتر جاي حالاً', 'A waiter is on the way') : t('طلبنا الحساب، الويتر جاي', 'Bill requested, waiter is coming'))
  }

  if (table === undefined) {
    return <div className="cust center" style={{ minHeight: '60vh' }} />
  }

  if (table === null) {
    return (
      <div className="cust" style={{ padding: 24 }}>
        <div className="card" style={{ marginTop: 60 }}>
          <h2 style={{ fontSize: 24 }}>{t('الطاولة مش موجودة', 'Table not found')}</h2>
          <p className="muted sm">
            {t('اللينك أو الـ QR مش صحيح. كلّم الويتر أو افتح من الأول.', 'This link or QR is not valid. Ask a waiter, or start again.')}
          </p>
          <Link className="btn btn-primary" to="/" style={{ marginTop: 10 }}>
            {t('الرئيسية', 'Home')}
          </Link>
        </div>
      </div>
    )
  }

  const visibleCats = (categories ?? []).filter((c) => c.active && (items ?? []).some((i) => i.categoryId === c.id))

  return (
    <div className="cust">
      <div className="cust-sticky">
        <div className="cust-head">
          <div className="row-between" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 10 }}>
              <Logo light size={34} />
              <div>
                <h1>{s.nameAr && lang === 'ar' ? s.nameAr : s.nameEn}</h1>
                <div style={{ fontSize: 11, color: 'rgba(246,239,227,.6)', letterSpacing: '.1em' }}>
                  {lang === 'ar' ? s.taglineAr : s.taglineEn}
                </div>
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className="table-pill">{table.label}</span>
              <LangToggle light />
            </div>
          </div>
          <div className="cust-actions">
            <button className="btn btn-sm" onClick={() => ping('waiter')} disabled={waiterCallOpen}>
              {waiterCallOpen ? t('الويتر جاي', 'Waiter on the way') : t('نادي الويتر', 'Call waiter')}
            </button>
            <button className="btn btn-sm" onClick={() => setSheet('bill')} disabled={!openOrders.length}>
              {t('اطلب الحساب', 'Request the bill')}
            </button>
            {openOrders.length > 0 && <span className="cust-actions-note">{billTotal ? money(billTotal, symbol) : ''}</span>}
          </div>
        </div>
        <div className="cat-bar">
          <div className="cat-bar-inner">
            <button className="chip" aria-pressed={activeCat === null} onClick={() => setActiveCat(null)}>
              {t('الكل', 'All')}
            </button>
            {visibleCats.map((c) => (
              <button
                key={c.id}
                className="chip"
                aria-pressed={activeCat === c.id}
                onClick={() => {
                  setActiveCat(c.id)
                  document.getElementById(`cat-${c.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              >
                {lang === 'ar' ? c.nameAr : c.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cust-hero">
        <div className="eyebrow">{lang === 'ar' ? table.zoneAr : table.zoneEn} · {t('طاولة', 'Table')} {table.label}</div>
        <h2>{t('أهلاً بيك، اختار من المنيو', 'Welcome — pick from the menu')}</h2>
        <div className="sm muted" style={{ marginTop: 4 }}>
          {t('الطلب بيوصل المطبخ على طول، وتقدر تتابع حالته من هنا.', 'Your order goes straight to the kitchen, and you can follow it here.')}
        </div>
      </div>

      {openOrders.length > 0 && (
        <div className="menu-section" style={{ paddingBottom: 4 }}>
          <h3>
            {t('طلباتك', 'Your orders')} <span>{openOrders.length}</span>
          </h3>
          <div className="col" style={{ gap: 9 }}>
            {openOrders.map((o) => {
              const idx = STEPS.findIndex((x) => x.k === o.status)
              return (
                <div className="order-card" key={o.id}>
                  <div className="row-between">
                    <div className="row" style={{ gap: 8 }}>
                      <b style={{ fontFamily: 'var(--ff-display)', fontSize: 16 }}>{o.code}</b>
                      <span className="tiny muted">
                        {clock(o.createdAt)} · {t('من', 'from')} {elapsed(o.createdAt)}
                      </span>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="status-track">
                    {STEPS.map((st, i) => (
                      <div key={st.k} className={`step ${i <= idx ? 'on' : ''}`}>
                        {lang === 'ar' ? st.ar : st.en}
                      </div>
                    ))}
                  </div>
                  <div className="rule-dot" style={{ margin: '6px 0 8px' }} />
                  {o.lines.map((l) => (
                    <div className="row-between sm" key={l.itemId} style={{ padding: '2px 0' }}>
                      <span>
                        <b className="mono">{l.qty}×</b> {lang === 'ar' ? l.nameAr : l.nameEn}
                      </span>
                      <span className="mono muted">{money(l.price * l.qty, symbol)}</span>
                    </div>
                  ))}
                  <div className="row-between" style={{ marginTop: 7, paddingTop: 7, borderTop: '1px dotted var(--line-2)' }}>
                    <span className="sm muted">{t('إجمالي التذكرة', 'Ticket total')}</span>
                    <b className="mono">{money(o.total, symbol)}</b>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {(activeCat ? visibleCats.filter((c) => c.id === activeCat) : visibleCats).map((c) => {
        const catItems = (items ?? []).filter((i) => i.categoryId === c.id)
        if (!catItems.length) return null
        return (
          <div className="menu-section" key={c.id} id={`cat-${c.id}`}>
            <h3>
              {lang === 'ar' ? c.nameAr : c.nameEn} <span>{catItems.length}</span>
            </h3>
            {catItems.map((it) => {
              const qty = cart[it.id] ?? 0
              return (
                <div className={`menu-item ${it.available ? '' : 'unavailable'}`} key={it.id}>
                  <div className="menu-item-body">
                    <div className="menu-item-title">
                      <b>{lang === 'ar' ? it.nameAr : it.nameEn}</b>
                      {it.popular ? <span className="badge" style={{ fontSize: 10, padding: '1px 7px' }}>{t('الأكثر طلبًا', 'Popular')}</span> : null}
                      <i />
                      <span className="price">{money(it.price, symbol)}</span>
                    </div>
                    <div className="menu-item-desc">{lang === 'ar' ? it.descAr : it.descEn}</div>
                    {!it.available && <div className="tiny" style={{ color: 'var(--danger)', marginTop: 3 }}>{t('غير متوفر دلوقتي', 'Unavailable right now')}</div>}
                  </div>
                  {it.available &&
                    (qty > 0 ? (
                      <div className="qty-stepper">
                        <button onClick={() => add(it.id, -1)} aria-label="minus">
                          −
                        </button>
                        <span>{qty}</span>
                        <button onClick={() => add(it.id, 1)} aria-label="plus">
                          +
                        </button>
                      </div>
                    ) : (
                      <button className="add-btn" onClick={() => add(it.id, 1)} aria-label="add">
                        +
                      </button>
                    ))}
                </div>
              )
            })}
          </div>
        )
      })}

      {cartCount > 0 && (
        <div className="cart-bar">
          <div className="grow">
            <div className="tiny muted">
              {cartCount} {t('صنف', 'items')}
            </div>
            <div className="total mono">{money(total, symbol)}</div>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setSheet('cart')}>
            {t('عرض الطلب', 'Review order')}
          </button>
        </div>
      )}

      {sheet === 'cart' && (
        <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && setSheet(null)}>
          <div className="sheet">
            <div className="row-between">
              <h3>{t('طلبك', 'Your order')}</h3>
              <button className="icon-btn" onClick={() => setSheet(null)}>
                ✕
              </button>
            </div>
            <div className="tiny muted" style={{ marginBottom: 8 }}>
              {t('طاولة', 'Table')} {table.label} · {lang === 'ar' ? table.zoneAr : table.zoneEn}
            </div>
            {lines.map((l) => (
              <div className="cart-line" key={l.itemId}>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>{lang === 'ar' ? l.nameAr : l.nameEn}</div>
                  <div className="tiny muted mono">{money(l.price, symbol)}</div>
                </div>
                <div className="qty-stepper">
                  <button onClick={() => add(l.itemId, -1)}>−</button>
                  <span>{l.qty}</span>
                  <button onClick={() => add(l.itemId, 1)}>+</button>
                </div>
                <div className="mono" style={{ minWidth: 68, textAlign: 'end', fontWeight: 600 }}>
                  {money(l.price * l.qty, symbol)}
                </div>
              </div>
            ))}
            <div style={{ marginTop: 12 }}>
              <div className="field">
                <label>{t('ملاحظة للمطبخ (اختياري)', 'Note for the kitchen (optional)')}</label>
                <textarea
                  className="textarea"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t('مثال: بدون شطة، الطلب سريع لو ممكن', 'e.g. no chilli, as fast as you can')}
                />
              </div>
              <div className="row-between" style={{ marginTop: 10 }}>
                <span className="sm muted">{t('عدد الأفراد', 'Guests')}</span>
                <div className="qty-stepper">
                  <button onClick={() => setGuests(Math.max(1, (guests ?? table.seats) - 1))}>−</button>
                  <span>{guests ?? table.seats}</span>
                  <button onClick={() => setGuests((guests ?? table.seats) + 1)}>+</button>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <div className="cart-total-row">
                <span>{t('المجموع', 'Subtotal')}</span>
                <span className="mono">{money(subtotal, symbol)}</span>
              </div>
              <div className="cart-total-row">
                <span>{t('ضريبة القيمة المضافة', 'VAT')} ({Math.round(s.taxRate * 100)}%)</span>
                <span className="mono">{money(tax, symbol)}</span>
              </div>
              <div className="cart-total-row">
                <span>{t('خدمة', 'Service')} ({Math.round(s.serviceRate * 100)}%)</span>
                <span className="mono">{money(service, symbol)}</span>
              </div>
              <div className="cart-total-row grand">
                <span>{t('الإجمالي', 'Total')}</span>
                <span className="mono">{money(total, symbol)}</span>
              </div>
            </div>
            <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} onClick={submit} disabled={sending || !lines.length}>
              {sending ? t('بيتبعت…', 'Sending…') : t('إرسال للمطبخ', 'Send to kitchen')}
            </button>
            <div className="tiny muted center" style={{ marginTop: 8 }}>
              {t('السعر بيتحسب في الفاتورة النهائية مع الضريبة والخدمة.', 'Tax and service are added to the final bill.')}
            </div>
          </div>
        </div>
      )}

      {sheet === 'bill' && (
        <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && setSheet(null)}>
          <div className="sheet">
            <div className="row-between">
              <h3>{t('الحساب', 'The bill')}</h3>
              <button className="icon-btn" onClick={() => setSheet(null)}>
                ✕
              </button>
            </div>
            <div className="tiny muted" style={{ marginBottom: 10 }}>
              {t('طاولة', 'Table')} {table.label} · {openOrders.length} {t('تذكرة مفتوحة', 'open tickets')}
            </div>
            {openOrders.map((o) => (
              <div key={o.id} style={{ padding: '8px 0', borderBottom: '1px dotted var(--line-2)' }}>
                <div className="row-between sm">
                  <b>
                    {o.code} · {clock(o.createdAt)}
                  </b>
                  <StatusBadge status={o.status} />
                </div>
                {o.lines.map((l) => (
                  <div className="row-between tiny muted" key={l.itemId}>
                    <span>
                      {l.qty}× {lang === 'ar' ? l.nameAr : l.nameEn}
                    </span>
                    <span className="mono">{money(l.price * l.qty, symbol)}</span>
                  </div>
                ))}
              </div>
            ))}
            <div className="cart-total-row grand">
              <span>{t('الإجمالي', 'Total')}</span>
              <span className="mono">{money(billTotal, symbol)}</span>
            </div>
            <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 14 }} onClick={() => ping('bill')} disabled={billCallOpen}>
              {billCallOpen ? t('طلبنا الحساب ✓', 'Bill requested ✓') : t('اطلب الحساب من الويتر', 'Ask the waiter for the bill')}
            </button>
            <div className="tiny muted center" style={{ marginTop: 8 }}>
              {t('الدفع مع الويتر على الطاولة.', 'Payment is with the waiter at the table.')}
            </div>
          </div>
        </div>
      )}

      <Toast msg={toast} />
    </div>
  )
}
