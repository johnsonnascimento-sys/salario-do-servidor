import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { publicAnalyticsUrl } from './utils/analyticsPrivacy';
import { AuthProvider } from './contexts/AuthContext';
import MainLayout from './components/MainLayout';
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
import QuickSimulation from './pages/QuickSimulation';
import UserAccess from './pages/UserAccess';
import UserDashboard from './pages/UserDashboard';
import UserPayslipsPage from './pages/UserPayslipsPage';
import UserPayslipDetailPage from './pages/UserPayslipDetailPage';

/** Endereço antigo: mantém parâmetros, âncora e estado. */
function LegacyRedirect({ to }: { to: string }) {
  const { search, hash, state } = useLocation();
  return <Navigate to={{ pathname: to, search, hash }} state={state} replace />;
}

function LegacyPayslipDetailRedirect() {
  const { id } = useParams();
  const { search, hash, state } = useLocation();
  return <Navigate to={{ pathname: `/minha-area/contracheques/${id ?? ''}`, search, hash }} state={state} replace />;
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
          {/* Endereços antigos da página inicial */}
          <Route path="/home" element={<LegacyRedirect to="/" />} />
          <Route path="/beta-access" element={<LegacyRedirect to="/" />} />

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
            <Route path="/" element={<Home />} />
            <Route path="/guias" element={<GuidesIndex />} />
            {/* Conteúdo dos órgãos arquivados, guardado em src/content/arquivo */}
            <Route path="/guias/remuneracao-servidor-tjsp" element={<Navigate to="/guias" replace />} />
            <Route path="/guias/remuneracao-policia-militar-sp-pmesp" element={<Navigate to="/guias" replace />} />
            <Route path="/tabelas/tjsp" element={<Navigate to="/tabelas" replace />} />
            <Route path="/guias/:slug" element={<GuideDetail />} />
            <Route path="/tabelas" element={<TablesIndex />} />
            <Route path="/tabelas/:slug" element={<TableDetail />} />
            <Route path="/comparar" element={<Compare />} />
            <Route path="/simulacao-rapida" element={<QuickSimulation />} />
            <Route path="/simulador/stm" element={<LegacyRedirect to="/simulador/jmu" />} />
            <Route path="/simulador/pm-sp" element={<LegacyRedirect to="/simulador/pmesp" />} />
            <Route path="/simulador/:slug" element={<Calculator />} />
            <Route path="/apoiar" element={<Donate />} />
            <Route path="/quem-somos" element={<About />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/minha-area" element={
              <UserRoute>
                <UserDashboard />
              </UserRoute>
            } />
            <Route path="/minha-area/contracheques" element={
              <UserRoute>
                <UserPayslipsPage />
              </UserRoute>
            } />
            <Route path="/minha-area/contracheques/:id" element={
              <UserRoute>
                <UserPayslipDetailPage />
              </UserRoute>
            } />
            <Route path="/minha-area/holerites" element={<LegacyRedirect to="/minha-area/contracheques" />} />
            <Route path="/minha-area/holerites/:id" element={<LegacyPayslipDetailRedirect />} />
          </Route>

          {/* Rota padrão para não encontrados */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
      {import.meta.env.PROD && (
        <Analytics
          beforeSend={(event) => {
            const url = publicAnalyticsUrl(event.url);
            return url ? { ...event, url } : null;
          }}
        />
      )}
    </BrowserRouter>
  );
}

export default App;
