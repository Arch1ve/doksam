import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CookieBanner } from './components/CookieBanner'
import { GoatCounterRouteTracker } from './components/GoatCounterRouteTracker'
import { HomePage } from './pages/HomePage'
import { InvoicePage } from './pages/InvoicePage'
import { ActPage } from './pages/ActPage'
import { ContractPage } from './pages/ContractPage'
import { ReceiptPage } from './pages/ReceiptPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { NpdCalculatorPage } from './pages/NpdCalculatorPage'
import { QrPage } from './pages/QrPage'
import { GuidePage } from './pages/GuidePage'
import { DirectoryPage } from './pages/DirectoryPage'
import { guides } from './content/guides'

export default function App() {
  return (
    <>
      <GoatCounterRouteTracker />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/schet" element={<InvoicePage />} />
          <Route path="/akt" element={<ActPage />} />
          <Route path="/dogovor" element={<ContractPage />} />
          <Route path="/raspiska" element={<ReceiptPage />} />
          <Route path="/qr-kod-po-rekvizitam" element={<QrPage />} />
          <Route path="/kalkulyator-npd" element={<NpdCalculatorPage />} />
          <Route path="/spravochnik" element={<DirectoryPage />} />
          {guides.map((guide) => (
            <Route key={guide.slug} path={`/${guide.slug}`} element={<GuidePage />} />
          ))}
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <CookieBanner />
    </>
  )
}
