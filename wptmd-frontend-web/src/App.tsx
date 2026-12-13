import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { WarungStoreProvider } from './context/WarungStoreContext'
import { HomeLauncherPage } from './pages/HomeLauncherPage'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminPrintQrPage } from './pages/admin/AdminPrintQrPage'
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage'
import { AdminTablesPage } from './pages/admin/AdminTablesPage'
import { CustomerBillPage } from './pages/customer/CustomerBillPage'
import { CustomerMenuPage } from './pages/customer/CustomerMenuPage'

export default function App() {
  return (
    <WarungStoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeLauncherPage />} />
          <Route path="/m/:qrToken" element={<CustomerMenuPage />} />
          <Route path="/m/:qrToken/bill" element={<CustomerBillPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/tables" element={<AdminTablesPage />} />
          <Route path="/admin/tables/print" element={<AdminPrintQrPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </WarungStoreProvider>
  )
}
