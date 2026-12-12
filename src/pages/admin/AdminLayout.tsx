import { NavLink, Outlet, Link } from 'react-router-dom'
import { LangToggle, useLang } from '../../lib/i18n'
import { Logo } from '../../components/ui'

export default function AdminLayout() {
  const { t } = useLang()
  const nav = [
    { to: '/admin', ar: 'لوحة اليوم', en: 'Today', end: true },
    { to: '/admin/orders', ar: 'الطلبات', en: 'Orders' },
    { to: '/admin/menu', ar: 'المنيو', en: 'Menu' },
    { to: '/admin/tables', ar: 'الطاولات', en: 'Tables' },
    { to: '/admin/reports', ar: 'التقارير', en: 'Reports' },
    { to: '/admin/settings', ar: 'الإعدادات', en: 'Settings' }
  ]
  return (
    <div className="admin">
      <aside className="side">
        <div className="brand">
          <Logo light size={34} />
          <div>
            <div className="brand-name">سُفرة</div>
            <div className="brand-sub">Restaurant OS</div>
          </div>
        </div>
        <nav className="side-nav">
          {nav.map((n, i) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <span className="n">{String(i + 1).padStart(2, '0')}</span>
              {t(n.ar, n.en)}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <Link to="/kitchen" style={{ color: 'rgba(246,239,227,.8)' }}>
            → {t('شاشة المطبخ', 'Kitchen display')}
          </Link>
          <div style={{ marginTop: 8 }}>
            <Link to="/" style={{ color: 'rgba(246,239,227,.55)' }}>
              ← {t('صفحة العرض', 'Showcase page')}
            </Link>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 6 }}>
          <LangToggle />
        </div>
        <Outlet />
      </main>
    </div>
  )
}
