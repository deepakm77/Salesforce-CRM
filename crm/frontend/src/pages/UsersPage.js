import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { usersAPI } from '../utils/api';

const ROLES = ['ADMIN', 'MANAGER', 'SALES_REP'];

function UserModal({ user, onClose, onSaved }) {
  const isEdit = !!user;
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', password: '', role: user?.role || 'SALES_REP' });
  const [loading, setLoading] = useState(false);
  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.name || !form.email || (!isEdit && !form.password)) return toast.error('Fill in required fields');
    setLoading(true);
    try {
      if (isEdit) await usersAPI.update(user.id, form);
      else await usersAPI.create(form);
      toast.success(isEdit ? 'User updated' : 'User created');
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save user');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{isEdit ? 'Edit User' : 'New User'}</span>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={set('name')} /></div>
          <div className="form-group"><label className="form-label">Email *</label><input className="form-input" type="email" value={form.email} onChange={set('email')} /></div>
          <div className="form-group"><label className="form-label">Password {isEdit ? '(leave blank to keep)' : '*'}</label><input className="form-input" type="password" value={form.password} onChange={set('password')} /></div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input form-select" value={form.role} onChange={set('role')}>
              {ROLES.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const fetchUsers = () => {
    usersAPI.getAll()
      .then(r => setUsers(r.data.data))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this user?')) return;
    try { await usersAPI.delete(id); toast.success('User deactivated'); fetchUsers(); }
    catch { toast.error('Failed to deactivate'); }
  };

  const roleColor = { ADMIN: 'var(--red)', MANAGER: 'var(--amber)', SALES_REP: 'var(--green)' };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Team</div>
          <div className="page-subtitle">{users.length} users</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New User</button>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {users.map(user => (
            <div key={user.id} className="card card-pad">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--accent-glow)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 600, color: 'var(--accent)', flexShrink: 0 }}>
                  {user.name[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: roleColor[user.role], background: `${roleColor[user.role]}20`, padding: '3px 9px', borderRadius: 999 }}>
                  {user.role.replace('_', ' ')}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                <div style={{ background: 'var(--bg-3)', borderRadius: 8, padding: '8px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{user._count?.leads || 0}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Leads</div>
                </div>
                <div style={{ background: 'var(--bg-3)', borderRadius: 8, padding: '8px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{user._count?.interactions || 0}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Interactions</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => { setEditUser(user); setShowModal(true); }}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDeactivate(user.id)}>Deactivate</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && <UserModal user={editUser} onClose={() => { setShowModal(false); setEditUser(null); }} onSaved={() => { setShowModal(false); setEditUser(null); fetchUsers(); }} />}
    </div>
  );
}
