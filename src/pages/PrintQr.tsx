import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { QrImage, tableUrl } from '../components/Qr'

export default function PrintQr() {
  const tables = useLiveQuery(() => db.dining.toArray().then((r) => r.sort((a, b) => a.label.localeCompare(b.label))), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])

  useEffect(() => {
    if (!tables) return
    const id = window.setTimeout(() => window.print(), 900)
    return () => window.clearTimeout(id)
  }, [tables])

  return (
    <div className="print-sheet" dir="rtl" style={{ maxWidth: 1000 }}>
      <div className="ph">
        <div>
          <h1 style={{ margin: 0 }}>{settings?.nameAr ?? 'سُفرة'}</h1>
          <div style={{ fontSize: 12, color: '#555' }}>امسح الكود واطلب من موبايلك · Scan to order from your phone</div>
        </div>
        <div style={{ fontSize: 12 }}>QR للطاولات</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 14 }}>
        {(tables ?? []).map((t) => (
          <div key={t.id} style={{ border: '1.5px solid #14201A', borderRadius: 10, padding: 10, textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--ff-display)', fontWeight: 700, fontSize: 20 }}>{t.label}</div>
            <div style={{ fontSize: 10.5, color: '#555', marginBottom: 6 }}>
              {t.zoneAr} · {t.seats} أفراد
            </div>
            <QrImage value={tableUrl(t.token)} size={150} />
          </div>
        ))}
      </div>
      <div className="no-print" style={{ marginTop: 16 }}>
        <button onClick={() => window.print()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #111', background: '#14201A', color: '#fff' }}>
          طباعة
        </button>
      </div>
    </div>
  )
}
