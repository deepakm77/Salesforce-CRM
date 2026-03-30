import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { leadsAPI } from '../../utils/api';

const SOURCES = ['WEBSITE','REFERRAL','COLD_CALL','EMAIL_CAMPAIGN','SOCIAL_MEDIA','TRADE_SHOW','OTHER'];
const STATUSES = ['NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST'];
const INDUSTRIES = ['Technology','Finance','Healthcare','Manufacturing','Retail','Education','Real Estate','Consulting','Other'];

export default function LeadModal({ lead, users, onClose, onSaved }) {
  const isEdit = !!lead;
  const [form, setForm] = useState({
    name: lead?.name || '',
    email: lead?.email || '',
    phone: lead?.phone || '',
    company: lead?.company || '',
    source: lead?.source || 'WEBSITE',
    industry: lead?.industry || '',
    status: lead?.status || 'NEW',
    dealValue: lead?.dealValue || '',
    notes: lead?.notes || '',
    assignedToId: lead?.assignedToId || '',
    lostReason: lead?.lostReason || '',
  });
  const [loading, setLoading] = useState(false);
  const [duplicates, setDuplicates] = useState([]);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (forceSave = false) => {
    if (!form.name || !form.email) return toast.error('Name and email are required');
    setLoading(true);
    try {
      const payload = { ...form, dealValue: form.dealValue ? parseFloat(form.dealValue) : null };
      if (forceSave) payload.forceSave = true;

      if (isEdit) {
        await leadsAPI.update(lead.id, payload);
        toast.success('Lead updated');
        onSaved();
      } else {
        await leadsAPI.create(payload);
        toast.success('Lead created');
        onSaved();
      }
    } catch (err) {
      if (err.response?.data?.code === 'DUPLICATE_DETECTED') {
        setDuplicates(err.response.data.duplicates);
      } else {
        toast.error(err.response?.data?.message || 'Failed to save lead');
      }
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{isEdit ? 'Edit Lead' : 'New Lead'}</span>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {duplicates.length > 0 && (
            <div style={{ background: 'rgba(245,166,35,0.1)', border: '1px solid rgba(245,166,35,0.3)', borderRadius: 8, padding: 14, marginBottom: 16 }}>
              <div style={{ color: 'var(--amber)', fontWeight: 500, marginBottom: 8 }}>⚠ Potential Duplicates Detected</div>
              {duplicates.map(d => (
                <div key={d.id} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  • {d.name} ({d.email}) — {d.reason} [{d.confidence}]
                </div>
              ))}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn btn-primary btn-sm" onClick={() => { setDuplicates([]); handleSubmit(true); }}>Save Anyway</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setDuplicates([])}>Cancel</button>
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input className="form-input" value={form.name} onChange={set('name')} placeholder="John Smith" />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input className="form-input" type="email" value={form.email} onChange={set('email')} placeholder="john@company.com" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" value={form.phone} onChange={set('phone')} placeholder="+1 555 0100" />
            </div>
            <div className="form-group">
              <label className="form-label">Company</label>
              <input className="form-input" value={form.company} onChange={set('company')} placeholder="Acme Inc" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Source</label>
              <select className="form-input form-select" value={form.source} onChange={set('source')}>
                {SOURCES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Industry</label>
              <select className="form-input form-select" value={form.industry} onChange={set('industry')}>
                <option value="">Select industry</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input form-select" value={form.status} onChange={set('status')}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Deal Value ($)</label>
              <input className="form-input" type="number" value={form.dealValue} onChange={set('dealValue')} placeholder="50000" />
            </div>
          </div>
          {form.status === 'LOST' && (
            <div className="form-group">
              <label className="form-label">Lost Reason</label>
              <input className="form-input" value={form.lostReason} onChange={set('lostReason')} placeholder="Budget constraints, chose competitor..." />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Assign To</label>
            <select className="form-input form-select" value={form.assignedToId} onChange={set('assignedToId')}>
              <option value="">Assign to user</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-input form-textarea" value={form.notes} onChange={set('notes')} placeholder="Any additional notes..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => handleSubmit(false)} disabled={loading}>
            {loading ? 'Saving...' : isEdit ? 'Update Lead' : 'Create Lead'}
          </button>
        </div>
      </div>
    </div>
  );
}
