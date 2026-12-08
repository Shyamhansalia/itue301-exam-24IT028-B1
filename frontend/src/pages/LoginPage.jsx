import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { dashboardPath } from '../utils/roleRoutes.js';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={dashboardPath(user.role)} replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'register') {
        await register(form.name, form.email, form.password);
        setNotice('Account created. You can log in now.');
        setMode('login');
      } else {
        const u = await login(form.email, form.password);
        navigate(dashboardPath(u.role));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <section className="hero">
        <h1>Send it fast.<br />Track every step.</h1>
        <p>Book a parcel in minutes and follow its journey from your local hub to the doorstep.</p>
      </section>

      <form className="card form" onSubmit={handleSubmit}>
        <h2>{mode === 'login' ? 'Log in' : 'Create your account'}</h2>
        {mode === 'register' && <p className="muted small">Public registration creates customer accounts. Staff accounts are provisioned securely by an administrator.</p>}
        {notice && <p className="alert alert-ok">{notice}</p>}
        {error && <p className="alert alert-error">{error}</p>}

        {mode === 'register' && (
          <label>Full name
            <input name="name" value={form.name} onChange={update} required />
          </label>
        )}
        <label>Email
          <input type="email" name="email" value={form.email} onChange={update} required />
        </label>
        <label>Password
          <input type="password" name="password" value={form.password} onChange={update} minLength={6} required />
        </label>

        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
        </button>
        <button type="button" className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Log in'}
        </button>
      </form>
    </div>
  );
}
