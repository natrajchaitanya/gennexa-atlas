import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Layout from './components/Layout'
import AuditTrail from './pages/compliance/AuditTrail'
import Changelog from './pages/compliance/Changelog'
import BreachDashboard from './pages/compliance/BreachDashboard'
import DataRequests from './pages/compliance/DataRequests'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/compliance/audit-trail" element={<AuditTrail />} />
          <Route path="/compliance/changelog" element={<Changelog />} />
          <Route path="/compliance/breaches" element={<BreachDashboard />} />
          <Route path="/compliance/data-requests" element={<DataRequests />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
