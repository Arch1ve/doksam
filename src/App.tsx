import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { InvoicePage } from './pages/InvoicePage'
import { ActPage } from './pages/ActPage'
import { ContractPage } from './pages/ContractPage'
import { ReceiptPage } from './pages/ReceiptPage'
import { PrivacyPage } from './pages/PrivacyPage'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/schet" element={<InvoicePage />} />
        <Route path="/akt" element={<ActPage />} />
        <Route path="/dogovor" element={<ContractPage />} />
        <Route path="/raspiska" element={<ReceiptPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
