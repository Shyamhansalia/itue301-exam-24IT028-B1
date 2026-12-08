import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);
const API_URL = import.meta.env.VITE_API_URL;

function readStored() {
  try {
    return { token: localStorage.getItem('sp_token'), user: JSON.parse(localStorage.getItem('sp_user')) };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStored);

  const logout = useCallback(() => {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_user');
    setAuth({ token: null, user: null });
  }, []);

  // Stores token + user after a successful login
  const login = async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    localStorage.setItem('sp_token', data.token);
    localStorage.setItem('sp_user', JSON.stringify(data.user));
    setAuth({ token: data.token, user: data.user });
    return data.user;
  };

  const register = async (name, email, password) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.errors?.[0] || data.message || 'Registration failed');
  };

  // Helper for every API call: adds the token and logs out automatically on 401.
  const api = useCallback(
    async (path, { method = 'GET', body } = {}) => {
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(auth.token && { Authorization: `Bearer ${auth.token}` }),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        logout();
        throw new Error('Your session has expired. Please log in again.');
      }
      if (!res.ok) throw new Error(data.errors?.[0] || data.message || 'Something went wrong');
      return data;
    },
    [auth.token, logout]
  );

  return (
    <AuthContext.Provider value={{ user: auth.user, token: auth.token, login, register, logout, api }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
