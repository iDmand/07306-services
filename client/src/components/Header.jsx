import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleSignInButton from './GoogleSignInButton';

export default function Header() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user, logout, loginAsDemo, loading } = useAuth();

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/services?q=${encodeURIComponent(query.trim())}`);
    }
  }

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        <Link to="/" className="flex items-center gap-2 flex-shrink-0">
          <span className="text-2xl">✂️</span>
          <span className="font-bold text-xl text-sky-600">07306<span className="text-slate-800">Services</span></span>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <input
              type="text"
              placeholder="Search barbers, salons, spas..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2 rounded-full border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
            />
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </form>

        <nav className="hidden md:flex items-center gap-3 text-sm font-medium">
          <Link to="/services" className="text-slate-600 hover:text-sky-600 transition-colors">Browse</Link>

          {!loading && (
            user ? (
              <>
                <span className="text-slate-500 text-xs bg-slate-100 px-2 py-1 rounded-full">{user.name}</span>
                {user.role === 'provider' ? (
                  <Link to="/dashboard" className="text-slate-600 hover:text-sky-600 transition-colors">Dashboard</Link>
                ) : (
                  <Link to="/onboard" className="text-sky-600 hover:text-sky-700 font-semibold transition-colors">Become a Provider</Link>
                )}
                <button onClick={logout} className="text-slate-400 hover:text-red-500 text-xs transition-colors">Logout</button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <GoogleSignInButton />
                <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
                  <button
                    onClick={() => loginAsDemo('customer')}
                    className="text-xs text-slate-500 hover:text-sky-600 border border-slate-200 px-2 py-1.5 rounded-lg hover:border-sky-300 transition-colors"
                  >
                    Demo Customer
                  </button>
                  <button
                    onClick={() => loginAsDemo('provider')}
                    className="text-xs text-emerald-600 hover:text-emerald-700 border border-emerald-200 px-2 py-1.5 rounded-lg hover:border-emerald-400 transition-colors"
                  >
                    Demo Provider
                  </button>
                </div>
              </div>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
