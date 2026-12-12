import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { deleteCategory, deleteItem, saveCategory, saveItem, toggleAvailable } from '../../db/repo'
import { money } from '../../lib/format'
import { useLang } from '../../lib/i18n'
import { Empty, Modal } from '../../components/ui'
import type { Category, MenuItem } from '../../db/types'

const blankItem = (categoryId: string): Partial<MenuItem> => ({
  categoryId,
  nameAr: '',
  nameEn: '',
  descAr: '',
  descEn: '',
  price: 0,
  available: 1,
  popular: 0,
  prep: 10
})

export default function MenuAdmin() {
  const { t, lang } = useLang()
  const categories = useLiveQuery(() => db.categories.orderBy('sort').toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const [activeCat, setActiveCat] = useState<string | 'all'>('all')
  const [q, setQ] = useState('')
  const [draft, setDraft] = useState<(Partial<MenuItem> & { isNew?: boolean }) | null>(null)
  const [catDraft, setCatDraft] = useState<(Partial<Category> & { isNew?: boolean }) | null>(null)

  const list = useMemo(() => {
    let out = items ?? []
    if (activeCat !== 'all') out = out.filter((i) => i.categoryId === activeCat)
    if (q.trim()) {
      const s = q.trim().toLowerCase()
      out = out.filter((i) => i.nameAr.toLowerCase().includes(s) || i.nameEn.toLowerCase().includes(s))
    }
    return out
  }, [items, activeCat, q])

  const catName = (id: string) => {
    const c = (categories ?? []).find((x) => x.id === id)
    return c ? (lang === 'ar' ? c.nameAr : c.nameEn) : id
  }

  async function submitItem() {
    if (!draft) return
    if (!draft.nameAr?.trim()) return
    await saveItem(draft)
    setDraft(null)
  }

  async function submitCat() {
    if (!catDraft) return
    if (!catDraft.nameAr?.trim()) return
    await saveCategory(catDraft)
    setCatDraft(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('المنيو', 'Menu')}</h1>
          <p>
            {items?.length ?? 0} {t('صنف', 'items')} · {categories?.length ?? 0} {t('قسم', 'categories')}
          </p>
        </div>
        <div className="row">
          <button className="btn btn-sm" onClick={() => setCatDraft({ isNew: true, nameAr: '', nameEn: '' })}>
            + {t('قسم', 'Category')}
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => setDraft({ ...blankItem(activeCat === 'all' ? categories?.[0]?.id ?? 'cat-main' : activeCat), isNew: true })}
          >
            + {t('صنف جديد', 'New item')}
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '260px 1fr' }}>
        <div className="panel">
          <div className="panel-head">
            <h2>{t('الأقسام', 'Categories')}</h2>
          </div>
          <div className="panel-body" style={{ padding: 8 }}>
            <button
              className={`side-link ${activeCat === 'all' ? 'active' : ''}`}
              style={{ width: '100%', color: activeCat === 'all' ? 'var(--ink)' : 'var(--ink-3)', background: activeCat === 'all' ? 'var(--ivory)' : 'transparent', border: 'none', textAlign: 'start' }}
              onClick={() => setActiveCat('all')}
            >
              {t('كل الأصناف', 'All items')} <span className="muted tiny">({items?.length ?? 0})</span>
            </button>
            {(categories ?? []).map((c) => {
              const n = (items ?? []).filter((i) => i.categoryId === c.id).length
              return (
                <div
                  key={c.id}
                  className={`side-link ${activeCat === c.id ? 'active' : ''}`}
                  style={{
                    color: activeCat === c.id ? 'var(--ink)' : 'var(--ink-3)',
                    background: activeCat === c.id ? 'var(--ivory)' : 'transparent',
                    cursor: 'pointer'
                  }}
                  onClick={() => setActiveCat(c.id)}
                >
                  <span className="grow" style={{ textAlign: 'start' }}>
                    {lang === 'ar' ? c.nameAr : c.nameEn} <span className="muted tiny">({n})</span>
                  </span>
                  <button
                    className="icon-btn"
                    style={{ width: 24, height: 24, fontSize: 11 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      setCatDraft({ ...c })
                    }}
                  >
                    ✎
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>{activeCat === 'all' ? t('كل الأصناف', 'All items') : catName(activeCat)}</h2>
            <input className="input" style={{ maxWidth: 220 }} placeholder={t('دوّر على صنف…', 'Search items…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="panel-body" style={{ padding: 0 }}>
            {list.length === 0 ? (
              <div style={{ padding: 18 }}>
                <Empty>{t('مفيش أصناف هنا', 'No items here')}</Empty>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{t('الصنف', 'Item')}</th>
                    <th>{t('القسم', 'Category')}</th>
                    <th>{t('السعر', 'Price')}</th>
                    <th>{t('متوفر', 'Available')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {list.map((it) => (
                    <tr key={it.id}>
                      <td>
                        <b>{lang === 'ar' ? it.nameAr : it.nameEn}</b>
                        <div className="tiny muted">{lang === 'ar' ? it.descAr : it.descEn}</div>
                      </td>
                      <td className="sm muted">{catName(it.categoryId)}</td>
                      <td className="mono">{money(it.price, 'ج.م')}</td>
                      <td>
                        <button className="switch" aria-checked={!!it.available} onClick={() => toggleAvailable(it.id)} aria-label="toggle">
                          <i />
                        </button>
                      </td>
                      <td>
                        <div className="tbl-actions">
                          <button className="icon-btn" onClick={() => setDraft({ ...it })}>
                            ✎
                          </button>
                          <button className="icon-btn danger" onClick={() => deleteItem(it.id)}>
                            ✕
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
      </div>

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.isNew ? t('صنف جديد', 'New item') : t('تعديل صنف', 'Edit item')} footer={
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-sm" onClick={() => setDraft(null)}>{t('إلغاء', 'Cancel')}</button>
          <button className="btn btn-sm btn-primary" onClick={submitItem}>{t('حفظ', 'Save')}</button>
        </div>
      }>
        {draft && (
          <div className="col" style={{ gap: 12 }}>
            <div className="field">
              <label>{t('الاسم بالعربي', 'Arabic name')}</label>
              <input className="input" value={draft.nameAr ?? ''} onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })} />
            </div>
            <div className="field">
              <label>{t('الاسم بالإنجليزي', 'English name')}</label>
              <input className="input" value={draft.nameEn ?? ''} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} />
            </div>
            <div className="field">
              <label>{t('الوصف بالعربي', 'Arabic description')}</label>
              <input className="input" value={draft.descAr ?? ''} onChange={(e) => setDraft({ ...draft, descAr: e.target.value })} />
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="field grow">
                <label>{t('السعر', 'Price')}</label>
                <input className="input mono" type="number" min={0} value={draft.price ?? 0} onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })} />
              </div>
              <div className="field grow">
                <label>{t('وقت التحضير (دقيقة)', 'Prep minutes')}</label>
                <input className="input mono" type="number" min={1} value={draft.prep ?? 10} onChange={(e) => setDraft({ ...draft, prep: Number(e.target.value) })} />
              </div>
            </div>
            <div className="field">
              <label>{t('القسم', 'Category')}</label>
              <select className="select" value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="row" style={{ gap: 18 }}>
              <label className="row sm" style={{ gap: 6 }}>
                <input type="checkbox" checked={!!draft.available} onChange={(e) => setDraft({ ...draft, available: e.target.checked ? 1 : 0 })} />
                {t('متوفر', 'Available')}
              </label>
              <label className="row sm" style={{ gap: 6 }}>
                <input type="checkbox" checked={!!draft.popular} onChange={(e) => setDraft({ ...draft, popular: e.target.checked ? 1 : 0 })} />
                {t('الأكثر طلبًا', 'Popular')}
              </label>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!catDraft} onClose={() => setCatDraft(null)} title={catDraft?.isNew ? t('قسم جديد', 'New category') : t('تعديل القسم', 'Edit category')} footer={
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {!catDraft?.isNew && catDraft?.id ? (
            <button
              className="btn btn-sm"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                deleteCategory(catDraft.id!)
                setCatDraft(null)
              }}
            >
              {t('حذف القسم وأصنافه', 'Delete category')}
            </button>
          ) : (
            <span />
          )}
          <div className="row">
            <button className="btn btn-sm" onClick={() => setCatDraft(null)}>{t('إلغاء', 'Cancel')}</button>
            <button className="btn btn-sm btn-primary" onClick={submitCat}>{t('حفظ', 'Save')}</button>
          </div>
        </div>
      }>
        {catDraft && (
          <div className="col" style={{ gap: 12 }}>
            <div className="field">
              <label>{t('الاسم بالعربي', 'Arabic name')}</label>
              <input className="input" value={catDraft.nameAr ?? ''} onChange={(e) => setCatDraft({ ...catDraft, nameAr: e.target.value })} />
            </div>
            <div className="field">
              <label>{t('الاسم بالإنجليزي', 'English name')}</label>
              <input className="input" value={catDraft.nameEn ?? ''} onChange={(e) => setCatDraft({ ...catDraft, nameEn: e.target.value })} />
            </div>
            <div className="field">
              <label>{t('الترتيب', 'Sort order')}</label>
              <input className="input mono" type="number" value={catDraft.sort ?? 1} onChange={(e) => setCatDraft({ ...catDraft, sort: Number(e.target.value) })} />
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
