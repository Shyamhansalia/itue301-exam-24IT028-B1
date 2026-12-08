import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import { dashboardPath } from './utils/roleRoutes.js';
import { useAuth } from './context/AuthContext.jsx';

function AppHome() {
  const { user } = useAuth();
  return user ? <Navigate to={dashboardPath(user.role)} replace /> : <LoginPage />;
}

// Loaded only when an agent opens /agent => separate JS chunk
const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));

export default function App() {
  return (
    <>
      <NavBar />
      <main className="container">
        <Routes>
          <Route path="/" element={<AppHome />} />
          <Route path="/customer" element={<ProtectedRoute roles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
          <Route path="/book" element={<ProtectedRoute roles={['customer']}><BookParcelPage /></ProtectedRoute>} />
          <Route path="/my-parcels" element={<ProtectedRoute roles={['customer']}><MyParcelsPage /></ProtectedRoute>} />
          <Route
            path="/agent"
            element={
              <ProtectedRoute roles={['agent']}>
                <Suspense fallback={<p className="state">Loading agent panel…</p>}>
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="*" element={<p className="state">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
