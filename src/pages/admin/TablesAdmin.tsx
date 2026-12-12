import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../../db/db'
import { closeTable, deleteTable, rotateToken, saveTable } from '../../db/repo'
import { useLang } from '../../lib/i18n'
import { Modal } from '../../components/ui'
import { QrImage, tableUrl } from '../../components/Qr'
import type { RTable } from '../../db/types'

export default function TablesAdmin() {
  const { t, lang } = useLang()
  const tables = useLiveQuery(() => db.dining.toArray().then((r) => r.sort((a, b) => a.label.localeCompare(b.label))), [])
  const orders = useLiveQuery(() => db.orders.filter((o) => o.status !== 'closed').toArray(), [])
  const [qr, setQr] = useState<RTable | null>(null)
  const [draft, setDraft] = useState<(Partial<RTable> & { isNew?: boolean }) | null>(null)

  const openFor = (id: string) => (orders ?? []).filter((o) => o.tableId === id)

  async function submit() {
    if (!draft) return
    await saveTable(draft)
    setDraft(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('الطاولات والـ QR', 'Tables & QR')}</h1>
          <p>
            {tables?.length ?? 0} {t('طاولة', 'tables')} · {(tables ?? []).filter((x) => x.status === 'occupied').length} {t('مشغولة', 'in use')}
          </p>
        </div>
        <div className="row">
          <Link className="btn btn-sm" to="/print/qr" target="_blank">
            {t('طباعة كل الـ QR', 'Print all QRs')}
          </Link>
          <button className="btn btn-sm btn-primary" onClick={() => setDraft({ isNew: true, seats: 4 })}>
            + {t('طاولة', 'Table')}
          </button>
        </div>
      </div>

      <div className="tables-grid">
        {(tables ?? []).map((tb) => {
          const open = openFor(tb.id)
          const due = open.reduce((a, o) => a + o.total, 0)
          return (
            <div className={`table-tile ${tb.status}`} key={tb.id}>
              <div className="row-between">
                <span className="lbl">{tb.label}</span>
                <span className={`badge ${tb.status === 'occupied' ? 'badge-new' : 'badge-served'}`}>
                  {tb.status === 'occupied' ? t('مشغولة', 'In use') : t('فاضية', 'Free')}
                </span>
              </div>
              <div className="meta">
                {lang === 'ar' ? tb.zoneAr : tb.zoneEn} · {tb.seats} {t('أفراد', 'seats')}
              </div>
              {open.length > 0 && (
                <div className="tiny" style={{ fontWeight: 600 }}>
                  {open.length} {t('تذكرة', 'tickets')} · {Math.round(due)} ج.م
                </div>
              )}
              <div className="row" style={{ gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                <button className="btn btn-sm" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => setQr(tb)}>
                  QR
                </button>
                <button className="btn btn-sm" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => setDraft({ ...tb })}>
                  ✎
                </button>
                {tb.status === 'occupied' && (
                  <button className="btn btn-sm btn-primary" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => closeTable(tb.id)}>
                    {t('تحصيل', 'Charge')}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <Modal open={!!qr} onClose={() => setQr(null)} title={qr ? `${t('QR الطاولة', 'QR for')} ${qr.label}` : ''}>
        {qr && (
          <div className="col" style={{ alignItems: 'center', gap: 10 }}>
            <QrImage value={tableUrl(qr.token)} size={250} className="qr-img" />
            <div className="tiny muted" style={{ wordBreak: 'break-all', textAlign: 'center' }} dir="ltr">
              {tableUrl(qr.token)}
            </div>
            <div className="row" style={{ gap: 8 }}>
              <a className="btn btn-sm" href={tableUrl(qr.token)} target="_blank" rel="noreferrer">
                {t('افتح', 'Open')}
              </a>
              <button
                className="btn btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(tableUrl(qr.token))
                }}
              >
                {t('انسخ اللينك', 'Copy link')}
              </button>
              <button className="btn btn-sm" onClick={() => rotateToken(qr.id)}>
                {t('QR جديد', 'New token')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.isNew ? t('طاولة جديدة', 'New table') : t('تعديل الطاولة', 'Edit table')} footer={
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {!draft?.isNew && draft?.id ? (
            <button
              className="btn btn-sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                deleteTable(draft.id!)
                setDraft(null)
              }}
            >
              {t('حذف', 'Delete')}
            </button>
          ) : (
            <span />
          )}
          <div className="row">
            <button className="btn btn-sm" onClick={() => setDraft(null)}>{t('إلغاء', 'Cancel')}</button>
            <button className="btn btn-sm btn-primary" onClick={submit}>{t('حفظ', 'Save')}</button>
          </div>
        </div>
      }>
        {draft && (
          <div className="col" style={{ gap: 12 }}>
            <div className="field">
              <label>{t('رقم/اسم الطاولة', 'Table label')}</label>
              <input className="input" value={draft.label ?? ''} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="field grow">
                <label>{t('المنطقة (عربي)', 'Zone (Arabic)')}</label>
                <input className="input" value={draft.zoneAr ?? ''} onChange={(e) => setDraft({ ...draft, zoneAr: e.target.value })} />
              </div>
              <div className="field grow">
                <label>{t('المنطقة (إنجليزي)', 'Zone (English)')}</label>
                <input className="input" value={draft.zoneEn ?? ''} onChange={(e) => setDraft({ ...draft, zoneEn: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>{t('عدد الأفراد', 'Seats')}</label>
              <input className="input mono" type="number" min={1} value={draft.seats ?? 4} onChange={(e) => setDraft({ ...draft, seats: Number(e.target.value) })} />
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
