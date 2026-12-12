import { Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Customer from './pages/Customer'
import Kitchen from './pages/Kitchen'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import Orders from './pages/admin/Orders'
import MenuAdmin from './pages/admin/MenuAdmin'
import TablesAdmin from './pages/admin/TablesAdmin'
import Reports from './pages/admin/Reports'
import SettingsPage from './pages/admin/SettingsPage'
import PrintReport from './pages/PrintReport'
import PrintQr from './pages/PrintQr'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/t/:token" element={<Customer />} />
      <Route path="/kitchen" element={<Kitchen />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="menu" element={<MenuAdmin />} />
        <Route path="tables" element={<TablesAdmin />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="/print/report" element={<PrintReport />} />
      <Route path="/print/qr" element={<PrintQr />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  )
}
