import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Header from './components/Header';
import Home from './pages/Home';
import Services from './pages/Services';
import Provider from './pages/Provider';
import AuthCallback from './pages/AuthCallback';
import Onboard from './pages/Onboard';
import Dashboard from './pages/Dashboard';
import Book from './pages/Book';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-slate-50">
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/provider/:id" element={<Provider />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/onboard" element={
                <ProtectedRoute><Onboard /></ProtectedRoute>
              } />
              <Route path="/dashboard" element={
                <ProtectedRoute requireProvider><Dashboard /></ProtectedRoute>
              } />
              <Route path="/book/:providerId" element={
                <ProtectedRoute><Book /></ProtectedRoute>
              } />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
