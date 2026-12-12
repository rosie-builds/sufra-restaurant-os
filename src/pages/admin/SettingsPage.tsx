import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, DEFAULT_SETTINGS } from '../../db/db'
import { resetDemoData, saveSettings } from '../../db/repo'
import { useLang } from '../../lib/i18n'
import type { Settings } from '../../db/types'

export default function SettingsPage() {
  const { t } = useLang()
  const current = useLiveQuery(() => db.settings.get('app'), [])
  const [form, setForm] = useState<Settings>(DEFAULT_SETTINGS)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (current) setForm(current)
  }, [current])

  function set<K extends keyof Settings>(k: K, v: Settings[K]) {
    setForm((f) => ({ ...f, [k]: v }))
    setSaved(false)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('الإعدادات', 'Settings')}</h1>
          <p>{t('بيانات المطعم والضرائب والخدمة', 'Restaurant details, tax and service')}</p>
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1fr 340px' }}>
        <div className="panel">
          <div className="panel-head">
            <h2>{t('بيانات المطعم', 'Restaurant')}</h2>
          </div>
          <div className="panel-body">
            <div className="col" style={{ gap: 12 }}>
              <div className="row" style={{ gap: 12 }}>
                <div className="field grow">
                  <label>{t('الاسم بالعربي', 'Arabic name')}</label>
                  <input className="input" value={form.nameAr} onChange={(e) => set('nameAr', e.target.value)} />
                </div>
                <div className="field grow">
                  <label>{t('الاسم بالإنجليزي', 'English name')}</label>
                  <input className="input" value={form.nameEn} onChange={(e) => set('nameEn', e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label>{t('الوصف المختصر', 'Tagline')}</label>
                <input className="input" value={form.taglineAr} onChange={(e) => set('taglineAr', e.target.value)} />
              </div>
              <div className="row" style={{ gap: 12 }}>
                <div className="field grow">
                  <label>{t('التليفون', 'Phone')}</label>
                  <input className="input" dir="ltr" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
                </div>
                <div className="field grow">
                  <label>{t('العنوان', 'Address')}</label>
                  <input className="input" value={form.addressAr} onChange={(e) => set('addressAr', e.target.value)} />
                </div>
              </div>
              <div className="row" style={{ gap: 12 }}>
                <div className="field grow">
                  <label>{t('الضريبة (%)', 'VAT (%)')}</label>
                  <input
                    className="input mono"
                    type="number"
                    min={0}
                    max={50}
                    value={Math.round(form.taxRate * 100)}
                    onChange={(e) => set('taxRate', Number(e.target.value) / 100)}
                  />
                </div>
                <div className="field grow">
                  <label>{t('الخدمة (%)', 'Service (%)')}</label>
                  <input
                    className="input mono"
                    type="number"
                    min={0}
                    max={50}
                    value={Math.round(form.serviceRate * 100)}
                    onChange={(e) => set('serviceRate', Number(e.target.value) / 100)}
                  />
                </div>
                <div className="field grow">
                  <label>{t('رمز العملة', 'Currency')}</label>
                  <input className="input" value={form.symbol} onChange={(e) => set('symbol', e.target.value)} />
                </div>
              </div>
              <div className="row">
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    await saveSettings(form)
                    setSaved(true)
                  }}
                >
                  {t('حفظ التعديلات', 'Save changes')}
                </button>
                {saved && <span className="sm" style={{ color: 'var(--ok)' }}>✓ {t('اتحفظ', 'Saved')}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head">
              <h2>{t('قاعدة البيانات', 'Database')}</h2>
            </div>
            <div className="panel-body">
              <p className="sm muted" style={{ marginTop: 0 }}>
                {t(
                  'كل البيانات محفوظة محليًا في IndexedDB (Dexie). ملف supabase/schema.sql في الكود فيه نفس الجداول لو عايز تنقلها لـ Supabase.',
                  'Everything is stored locally in IndexedDB (Dexie). supabase/schema.sql in the source mirrors these tables for a Supabase migration.'
                )}
              </p>
              <button className="btn btn-sm" style={{ color: 'var(--danger)' }} onClick={resetDemoData}>
                {t('رجّع بيانات الديمو من الأول', 'Reset demo data')}
              </button>
            </div>
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2>{t('ملاحظة', 'Note')}</h2>
            </div>
            <div className="panel-body sm muted">
              {t(
                'ده بناء محلي كامل. ربط Supabase بيحتاج مفاتيح المشروع (URL + anon key) وتشغيل schema.sql، وبعدها استبدال طبقة Dexie بطبقة Supabase.',
                'This is a complete local build. Wiring Supabase needs project keys (URL + anon key), running schema.sql, then swapping the Dexie data layer for a Supabase one.'
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
