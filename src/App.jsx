import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { PageLoader } from './components/Loaders';
import PublicLayout from './layouts/PublicLayout';
import AuthLayout from './layouts/AuthLayout';
import AppLayout from './layouts/AppLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Certificates from './pages/Certificates';
import CertificateDetail from './pages/CertificateDetail';
import CertificateForm from './pages/CertificateForm';
import Checklist from './pages/Checklist';
import Reminders from './pages/Reminders';
import Settings from './pages/Settings';
import History from './pages/History';
import Scan from './pages/Scan';
import Modify from './pages/Modify';
import Drafts from './pages/Drafts';
import Apply from './pages/Apply';
import Exams from './pages/Exams';
import NotFound from './pages/NotFound';

function Protected({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <PageLoader label="Opening your vault" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function GuestOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <PageLoader />;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
      </Route>

      <Route element={<GuestOnly><AuthLayout /></GuestOnly>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route
        element={
          <Protected>
            <DataProvider>
              <AppLayout />
            </DataProvider>
          </Protected>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/certificates" element={<Certificates />} />
        <Route path="/certificates/new" element={<Scan />} />
        <Route path="/certificates/upload" element={<CertificateForm />} />
        <Route path="/certificates/:id" element={<CertificateDetail />} />
        <Route path="/certificates/:id/edit" element={<CertificateForm />} />
        <Route path="/history" element={<History />} />
        <Route path="/drafts" element={<Drafts />} />
        <Route path="/apply" element={<Apply />} />
        <Route path="/exams" element={<Exams />} />
        <Route path="/modify" element={<Modify />} />
        <Route path="/checklist" element={<Checklist />} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
