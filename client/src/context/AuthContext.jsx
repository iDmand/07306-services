import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => r.json())
      .then(data => setUser(data.user || null))
      .catch(() => setUser(null));
  }, []);

  function login() {
    window.location.href = '/api/auth/google';
  }

  async function loginAsDemo(role) {
    await fetch('/api/auth/demo', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    await refreshUser();
  }

  function logout() {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
      .then(() => setUser(null));
  }

  function refreshUser() {
    return fetch('/api/auth/me', { credentials: 'include' })
      .then(r => r.json())
      .then(data => { setUser(data.user || null); return data.user; });
  }

  return (
    <AuthContext.Provider value={{ user, login, loginAsDemo, logout, refreshUser, loading: user === undefined }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
