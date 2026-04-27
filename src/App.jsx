// src/App.jsx - Private version for Yasodha Tailoring
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Customers from '@/pages/Customers';
import CustomerDetail from '@/pages/CustomerDetail';
import Orders from '@/pages/Orders';
import Payments from '@/pages/Payments';
import Reports from '@/pages/Reports';
import Tutorials from '@/pages/Tutorials';
import Settings from '@/pages/Settings';
import CustomerPortal from '@/pages/CustomerPortal';
import Expenses from '@/pages/Expenses';
import Gallery from '@/pages/Gallery';
import LoginPage from '@/pages/LoginPage';
import CustomerRequests from '@/pages/CustomerRequests';
import DeliveryCalendar from '@/pages/DeliveryCalendar';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isAuthenticated, authError, isTailor } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route path="/portal" element={<CustomerPortal />} />
      <Route path="/customer-requests" element={<CustomerRequests />} />
      <Route path="/delivery-calendar" element={<DeliveryCalendar />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerDetail />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/tutorials" element={<Tutorials />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/gallery" element={<Gallery />} />
        
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <AuthProvider>
          <AuthenticatedApp />
          <Toaster />
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  )
}

export default App