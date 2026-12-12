import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, DEFAULT_SETTINGS } from '../../db/db'
import { buildReport, downloadJson } from '../../lib/report'
import { dayKey, dayLabel, hourLabel, money } from '../../lib/format'
import { useLang } from '../../lib/i18n'
import { Empty } from '../../components/ui'

export default function Reports() {
  const { t, lang } = useLang()
  const [date, setDate] = useState(dayKey(Date.now()))
  const orders = useLiveQuery(() => db.orders.toArray(), [])
  const items = useLiveQuery(() => db.items.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const tables = useLiveQuery(() => db.dining.toArray(), [])
  const settings = useLiveQuery(() => db.settings.get('app'), [])
  const s = settings ?? DEFAULT_SETTINGS

  const report = useMemo(
    () => buildReport(date, orders ?? [], items ?? [], categories ?? [], tables ?? []),
    [date, orders, items, categories, tables]
  )

  const maxHour = Math.max(1, ...report.byHour.map((h) => h.total))
  const maxCat = Math.max(1, ...report.byCategory.map((c) => c.total))

  function exportJson() {
    downloadJson(`sufra-report-${date}.json`, {
      restaurant: { name: s.nameAr, nameEn: s.nameEn, phone: s.phone, address: s.addressAr, currency: s.currency, taxRate: s.taxRate, serviceRate: s.serviceRate },
      generatedAt: new Date().toISOString(),
      report: {
        date,
        revenue: report.revenue,
        subtotal: report.subtotal,
        tax: report.tax,
        service: report.service,
        tickets: report.tickets,
        guests: report.guests,
        averageTicket: report.avg,
        itemsSold: report.items,
        byHour: report.byHour.filter((h) => h.total > 0),
        byCategory: report.byCategory,
        topItems: report.topItems,
        byTable: report.byTable
      },
      raw: { orders: report.closed }
    })
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('التقارير', 'Reports')}</h1>
          <p>{dayLabel(date, lang)}</p>
        </div>
        <div className="row wrap">
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ maxWidth: 170 }} />
          <button className="btn btn-sm" onClick={exportJson}>
            {t('تصدير JSON', 'Export JSON')}
          </button>
          <a className="btn btn-sm btn-ink" href={`/print/report?date=${date}`} target="_blank" rel="noreferrer">
            {t('تصدير PDF', 'Export PDF')}
          </a>
        </div>
      </div>

      <div className="stats">
        <div className="stat accent">
          <div className="k">{t('إجمالي المبيعات', 'Revenue')}</div>
          <div className="v mono">{money(report.revenue, s.symbol)}</div>
          <div className="s">{t('شامل الضريبة والخدمة', 'incl. VAT and service')}</div>
        </div>
        <div className="stat">
          <div className="k">{t('عدد التذاكر', 'Tickets')}</div>
          <div className="v mono">{report.tickets}</div>
          <div className="s">{report.items} {t('صنف اتباع', 'items sold')}</div>
        </div>
        <div className="stat">
          <div className="k">{t('متوسط الفاتورة', 'Average ticket')}</div>
          <div className="v mono">{money(report.avg, s.symbol)}</div>
          <div className="s">{report.guests} {t('ضيف', 'guests')}</div>
        </div>
        <div className="stat">
          <div className="k">{t('ضريبة + خدمة', 'VAT + service')}</div>
          <div className="v mono">{money(report.tax + report.service, s.symbol)}</div>
          <div className="s">
            {money(report.tax, s.symbol)} + {money(report.service, s.symbol)}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head">
            <h2>{t('المبيعات بالساعة', 'Sales by hour')}</h2>
          </div>
          <div className="panel-body">
            {report.tickets === 0 ? (
              <Empty>{t('مفيش مبيعات في اليوم ده', 'No sales on this day')}</Empty>
            ) : (
              report.byHour.map((h) => (
                <div className="bar-row" key={h.h}>
                  <span className="lab mono">{hourLabel(h.h)}</span>
                  <div className="track">
                    <div className="fill" style={{ width: `${(h.total / maxHour) * 100}%`, opacity: h.total ? 1 : 0.15 }} />
                  </div>
                  <span className="val">{h.total ? Math.round(h.total) : '—'}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="panel">
            <div className="panel-head">
              <h2>{t('حسب القسم', 'By category')}</h2>
            </div>
            <div className="panel-body">
              {report.byCategory.length === 0 ? (
                <Empty>{t('لا يوجد', 'None')}</Empty>
              ) : (
                report.byCategory.map((c) => (
                  <div className="bar-row" key={c.id}>
                    <span className="lab">{lang === 'ar' ? c.ar : c.en}</span>
                    <div className="track">
                      <div className="fill alt" style={{ width: `${(c.total / maxCat) * 100}%` }} />
                    </div>
                    <span className="val">{Math.round(c.total)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>{t('إيراد كل طاولة', 'Revenue by table')}</h2>
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              {report.byTable.length === 0 ? (
                <div style={{ padding: 16 }}>
                  <Empty>{t('لا يوجد', 'None')}</Empty>
                </div>
              ) : (
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>{t('الطاولة', 'Table')}</th>
                      <th>{t('تذاكر', 'Tickets')}</th>
                      <th>{t('الإيراد', 'Revenue')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byTable.map((tb) => (
                      <tr key={tb.label}>
                        <td>
                          <b>{tb.label}</b>
                        </td>
                        <td className="mono">{tb.tickets}</td>
                        <td className="mono">{money(tb.total, s.symbol)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <h2>{t('الأصناف الأكثر مبيعًا', 'Best sellers')}</h2>
        </div>
        <div className="panel-body" style={{ padding: 0 }}>
          {report.topItems.length === 0 ? (
            <div style={{ padding: 16 }}>
              <Empty>{t('لا يوجد', 'None')}</Empty>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t('الصنف', 'Item')}</th>
                  <th>{t('الكمية', 'Qty')}</th>
                  <th>{t('الإيراد', 'Revenue')}</th>
                </tr>
              </thead>
              <tbody>
                {report.topItems.map((it, i) => (
                  <tr key={it.id}>
                    <td className="mono muted">{i + 1}</td>
                    <td>{lang === 'ar' ? it.ar : it.en}</td>
                    <td className="mono">{it.qty}</td>
                    <td className="mono">{money(it.total, s.symbol)}</td>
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
