import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import MainLayout from './components/MainLayout';
import ComingSoon from './pages/ComingSoon';
import Home from './pages/Home';
import Calculator from './pages/Calculator';
import Login from './pages/Login';
import AdminHub from './pages/AdminHub';
import AdminGlobal from './pages/AdminGlobal';
import AdminPower from './pages/AdminPower';
import AdminOrg from './pages/AdminOrg';
import AdminUsers from './pages/AdminUsers';
import AdminManual from './pages/AdminManual';
import AdminNormativeCatalog from './pages/AdminNormativeCatalog';
import AdminRoute from './components/AdminRoute';
import UserRoute from './components/UserRoute';
import Donate from './pages/Donate';
import About from './pages/About';
import Privacy from './pages/Privacy';
import GuidesIndex from './pages/GuidesIndex';
import GuideDetail from './pages/GuideDetail';
import TablesIndex from './pages/TablesIndex';
import TableDetail from './pages/TableDetail';
import Compare from './pages/Compare';
import UserAccess from './pages/UserAccess';
import UserDashboard from './pages/UserDashboard';
import UserPayslipsPage from './pages/UserPayslipsPage';
import UserPayslipDetailPage from './pages/UserPayslipDetailPage';

function LegacySimulatorRedirect({ to }: { to: string }) {
  const { search, hash, state } = useLocation();
  return <Navigate to={{ pathname: to, search, hash }} state={state} replace />;
}

function App() {
  if (typeof window !== 'undefined'
    && window.location.hostname.endsWith('vercel.app')
    && import.meta.env.VITE_VERCEL_ENV !== 'preview') {
    const target = `https://www.salariodoservidor.com.br${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.location.replace(target);
    return null;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Coming Soon Page (Default Landing) */}
          <Route path="/" element={<ComingSoon />} />

          {/* Redirect /home to /beta-access */}
          <Route path="/home" element={<Navigate to="/beta-access" replace />} />

          {/* Rotas de Login/Admin */}
          <Route path="/login" element={<Login />} />
          <Route path="/acesso" element={<UserAccess />} />
          <Route path="/admin" element={
            <AdminRoute>
              <Navigate to="/admin/hub" replace />
            </AdminRoute>
          } />
          <Route path="/admin/hub" element={
            <AdminRoute>
              <AdminHub />
            </AdminRoute>
          } />
          <Route path="/admin/global" element={
            <AdminRoute>
              <AdminGlobal />
            </AdminRoute>
          } />
          <Route path="/admin/power" element={
            <AdminRoute>
              <AdminPower />
            </AdminRoute>
          } />
          <Route path="/admin/org" element={
            <AdminRoute>
              <AdminOrg />
            </AdminRoute>
          } />
          <Route path="/admin/manual" element={
            <AdminRoute>
              <AdminManual />
            </AdminRoute>
          } />
          <Route path="/admin/normas" element={
            <AdminRoute>
              <AdminNormativeCatalog />
            </AdminRoute>
          } />
          <Route path="/admin/users" element={
            <AdminRoute>
              <AdminUsers />
            </AdminRoute>
          } />

          {/* Rotas que USAM o MainLayout */}
          <Route element={<MainLayout />}>
            <Route path="/beta-access" element={<Home />} />
            <Route path="/guias" element={<GuidesIndex />} />
            <Route path="/guias/:slug" element={<GuideDetail />} />
            <Route path="/tabelas" element={<TablesIndex />} />
            <Route path="/tabelas/:slug" element={<TableDetail />} />
            <Route path="/comparar" element={<Compare />} />
            <Route path="/simulador/stm" element={<LegacySimulatorRedirect to="/simulador/jmu" />} />
            <Route path="/simulador/pm-sp" element={<LegacySimulatorRedirect to="/simulador/pmesp" />} />
            <Route path="/simulador/:slug" element={<Calculator />} />
            <Route path="/apoiar" element={<Donate />} />
            <Route path="/quem-somos" element={<About />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/minha-area" element={
              <UserRoute>
                <UserDashboard />
              </UserRoute>
            } />
            <Route path="/minha-area/holerites" element={
              <UserRoute>
                <UserPayslipsPage />
              </UserRoute>
            } />
            <Route path="/minha-area/holerites/:id" element={
              <UserRoute>
                <UserPayslipDetailPage />
              </UserRoute>
            } />
          </Route>

          {/* Rota padrão para não encontrados */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
