import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@crm.com');
  const [password, setPassword] = useState('admin123');
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(email, password);
    if (result.success) {
      toast.success('Welcome back!');
      navigate('/dashboard');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20 }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 24, fontWeight: 700, color: 'var(--accent)', letterSpacing: -0.5, marginBottom: 6 }}>SalesForge</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Sign in to your CRM workspace</div>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@company.com" />
            </div>
            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Password</label>
              <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            <button className="btn btn-primary w-full" type="submit" disabled={isLoading} style={{ justifyContent: 'center', height: 40 }}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="card" style={{ marginTop: 16, padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 500 }}>Demo Credentials</div>
          {[
            { label: 'Admin', email: 'admin@crm.com', pass: 'admin123', color: 'var(--accent)' },
            { label: 'Manager', email: 'manager@crm.com', pass: 'rep123', color: 'var(--purple)' },
            { label: 'Sales Rep', email: 'sarah@crm.com', pass: 'rep123', color: 'var(--green)' },
          ].map(u => (
            <button key={u.email} onClick={() => { setEmail(u.email); setPassword(u.pass); }}
              style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 12px', cursor: 'pointer', marginBottom: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: u.color, flexShrink: 0 }} />
              <span style={{ fontSize: 12, color: 'var(--text)', fontFamily: 'var(--font)' }}>{u.label}</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{u.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
