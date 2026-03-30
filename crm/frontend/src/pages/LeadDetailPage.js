import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { leadsAPI, interactionsAPI, meetingsAPI, documentsAPI } from '../utils/api';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
const ScorePill = ({ score }) => {
  const cls = score >= 70 ? 'score-high' : score >= 40 ? 'score-mid' : 'score-low';
  return <span className={`score-pill ${cls}`}>{score}</span>;
};

const INTERACTION_TYPES = ['CALL', 'EMAIL', 'MEETING', 'NOTE', 'TASK'];
const STATUSES = ['NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST'];

function InteractionForm({ leadId, onSaved }) {
  const [form, setForm] = useState({ type: 'CALL', notes: '', subject: '', outcome: '' });
  const [loading, setLoading] = useState(false);
  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.notes) return toast.error('Notes are required');
    setLoading(true);
    try {
      await interactionsAPI.create({ leadId, ...form });
      toast.success('Interaction logged');
      setForm({ type: 'CALL', notes: '', subject: '', outcome: '' });
      onSaved();
    } catch { toast.error('Failed to log interaction'); }
    finally { setLoading(false); }
  };

  return (
    <div className="card card-pad mb-4">
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Log Interaction</div>
      <div className="form-row mb-3">
        <div>
          <label className="form-label">Type</label>
          <select className="form-input form-select" value={form.type} onChange={set('type')}>
            {INTERACTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Subject</label>
          <input className="form-input" value={form.subject} onChange={set('subject')} placeholder="Follow-up call..." />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-input form-textarea" value={form.notes} onChange={set('notes')} placeholder="What happened? Key takeaways..." style={{ minHeight: 70 }} />
      </div>
      <div className="form-group">
        <label className="form-label">Outcome</label>
        <input className="form-input" value={form.outcome} onChange={set('outcome')} placeholder="Positive, scheduled follow-up..." />
      </div>
      <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={loading}>
        {loading ? 'Saving...' : 'Log Interaction'}
      </button>
    </div>
  );
}

function MeetingForm({ leadId, onSaved }) {
  const [form, setForm] = useState({ title: '', startTime: '', endTime: '', platform: 'google_meet', description: '' });
  const [loading, setLoading] = useState(false);
  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.title || !form.startTime || !form.endTime) return toast.error('Fill in required fields');
    setLoading(true);
    try {
      await meetingsAPI.create({ leadId, ...form });
      toast.success('Meeting scheduled');
      setForm({ title: '', startTime: '', endTime: '', platform: 'google_meet', description: '' });
      onSaved();
    } catch { toast.error('Failed to schedule meeting'); }
    finally { setLoading(false); }
  };

  return (
    <div className="card card-pad mb-4">
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Schedule Meeting</div>
      <div className="form-group">
        <label className="form-label">Title</label>
        <input className="form-input" value={form.title} onChange={set('title')} placeholder="Product demo..." />
      </div>
      <div className="form-row mb-3">
        <div>
          <label className="form-label">Start Time</label>
          <input className="form-input" type="datetime-local" value={form.startTime} onChange={set('startTime')} />
        </div>
        <div>
          <label className="form-label">End Time</label>
          <input className="form-input" type="datetime-local" value={form.endTime} onChange={set('endTime')} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Platform</label>
        <select className="form-input form-select" value={form.platform} onChange={set('platform')}>
          <option value="google_meet">Google Meet</option>
          <option value="zoom">Zoom</option>
          <option value="teams">Microsoft Teams</option>
          <option value="in_person">In Person</option>
        </select>
      </div>
      <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={loading}>
        {loading ? 'Scheduling...' : 'Schedule Meeting'}
      </button>
    </div>
  );
}

const INTERACTION_ICONS = { CALL: '📞', EMAIL: '✉️', MEETING: '🗓️', NOTE: '📝', TASK: '✅' };

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('timeline');
  const [statusChanging, setStatusChanging] = useState(false);
  const fileRef = React.useRef();

  const fetchLead = async () => {
    try {
      const { data } = await leadsAPI.getById(id);
      setLead(data.data);
    } catch { toast.error('Failed to load lead'); navigate('/leads'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLead(); }, [id]);

  const handleStatusChange = async (status) => {
    setStatusChanging(true);
    try {
      await leadsAPI.updateStatus(id, status);
      toast.success(`Status updated to ${status}`);
      fetchLead();
    } catch { toast.error('Failed to update status'); }
    finally { setStatusChanging(false); }
  };

  const handleDocUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await documentsAPI.upload(id, formData);
      toast.success('Document uploaded');
      fetchLead();
    } catch { toast.error('Upload failed'); }
    e.target.value = '';
  };

  const handleDeleteDoc = async (docId) => {
    if (!window.confirm('Delete this document?')) return;
    try { await documentsAPI.delete(docId); toast.success('Deleted'); fetchLead(); }
    catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div className="loading">Loading lead...</div>;
  if (!lead) return null;

  const allTimeline = [
    ...lead.interactions.map(i => ({ ...i, _type: 'interaction', date: i.createdAt })),
    ...lead.meetings.map(m => ({ ...m, _type: 'meeting', date: m.startTime })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/leads')}>← Back</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <h1 style={{ fontSize: 22, fontWeight: 600 }}>{lead.name}</h1>
            <StatusBadge status={lead.status} />
            <ScorePill score={lead.leadScore} />
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            {lead.company && <span>{lead.company} · </span>}
            <span>{lead.email}</span>
            {lead.phone && <span> · {lead.phone}</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="form-input form-select" style={{ width: 170 }} value={lead.status} onChange={e => handleStatusChange(e.target.value)} disabled={statusChanging}>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        {/* Left: Timeline + tabs */}
        <div>
          <div className="tabs mb-4">
            {[['timeline', 'Timeline'], ['meetings', 'Meetings'], ['documents', 'Documents']].map(([key, label]) => (
              <button key={key} className={`tab ${activeTab === key ? 'active' : ''}`} onClick={() => setActiveTab(key)}>{label}</button>
            ))}
          </div>

          {activeTab === 'timeline' && (
            <>
              <InteractionForm leadId={id} onSaved={fetchLead} />
              <div className="card">
                <div className="card-header"><span className="card-title">Interaction Timeline</span></div>
                <div style={{ padding: '8px 0' }}>
                  {allTimeline.length === 0 && <div className="empty-state"><div className="empty-state-icon">📋</div><div className="empty-state-desc">No interactions yet</div></div>}
                  {allTimeline.map((item, idx) => (
                    <div key={item.id} style={{ display: 'flex', gap: 12, padding: '12px 20px', borderBottom: idx < allTimeline.length - 1 ? '1px solid var(--border)' : 'none' }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
                        {item._type === 'meeting' ? '🗓️' : INTERACTION_ICONS[item.type] || '📝'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                          <span style={{ fontWeight: 500, fontSize: 13 }}>
                            {item._type === 'meeting' ? item.title : (item.subject || item.type)}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>by {item.user?.name}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                          {item._type === 'meeting'
                            ? `Meeting · ${item.platform} · ${item.meetingLink ? <a href={item.meetingLink} style={{ color: 'var(--accent)' }}>Join</a> : 'No link'}`
                            : item.notes}
                        </div>
                        {item.outcome && <div style={{ fontSize: 11, color: 'var(--green)' }}>✓ {item.outcome}</div>}
                        <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                          {format(new Date(item.date), 'MMM d, yyyy HH:mm')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'meetings' && (
            <>
              <MeetingForm leadId={id} onSaved={fetchLead} />
              <div className="card">
                <div className="card-header"><span className="card-title">Meetings ({lead.meetings.length})</span></div>
                {lead.meetings.length === 0
                  ? <div className="empty-state"><div className="empty-state-icon">🗓️</div><div className="empty-state-desc">No meetings scheduled</div></div>
                  : lead.meetings.map(m => (
                    <div key={m.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 500, marginBottom: 4 }}>{m.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{format(new Date(m.startTime), 'MMM d, yyyy HH:mm')} · {m.platform}</div>
                      {m.meetingLink && <a href={m.meetingLink} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>🔗 Join Meeting</a>}
                    </div>
                  ))
                }
              </div>
            </>
          )}

          {activeTab === 'documents' && (
            <>
              <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={handleDocUpload} />
              <button className="btn btn-secondary mb-4" onClick={() => fileRef.current.click()}>↑ Upload Document</button>
              <div className="card">
                <div className="card-header"><span className="card-title">Documents ({lead.documents.length})</span></div>
                {lead.documents.length === 0
                  ? <div className="empty-state"><div className="empty-state-icon">📎</div><div className="empty-state-desc">No documents attached</div></div>
                  : lead.documents.map(doc => (
                    <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 20 }}>📄</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{(doc.size / 1024).toFixed(0)} KB · {format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</div>
                      </div>
                      <a href={`${process.env.REACT_APP_API_URL?.replace('/api', '')}${doc.url}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">↓</a>
                      <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDeleteDoc(doc.id)}>✕</button>
                    </div>
                  ))
                }
              </div>
            </>
          )}
        </div>

        {/* Right: Lead info sidebar */}
        <div>
          <div className="card mb-4">
            <div className="card-header"><span className="card-title">Lead Details</span></div>
            <div className="card-body">
              {[
                ['Industry', lead.industry || '—'],
                ['Source', lead.source?.replace('_', ' ') || '—'],
                ['Deal Value', lead.dealValue ? `$${lead.dealValue.toLocaleString()}` : '—'],
                ['Lead Score', null],
                ['Assigned To', lead.assignedTo?.name || '—'],
                ['Created', format(new Date(lead.createdAt), 'MMM d, yyyy')],
                ['Last Contact', lead.lastContactedAt ? format(new Date(lead.lastContactedAt), 'MMM d, yyyy') : '—'],
              ].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</span>
                  {label === 'Lead Score'
                    ? <ScorePill score={lead.leadScore} />
                    : <span style={{ fontSize: 12, fontWeight: 500 }}>{value}</span>}
                </div>
              ))}
              {lead.tags?.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Tags</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {lead.tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {lead.notes && (
            <div className="card mb-4">
              <div className="card-header"><span className="card-title">Notes</span></div>
              <div className="card-body">
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{lead.notes}</p>
              </div>
            </div>
          )}

          {/* Status history */}
          <div className="card">
            <div className="card-header"><span className="card-title">Status History</span></div>
            <div style={{ padding: '8px 0', maxHeight: 240, overflowY: 'auto' }}>
              {lead.statusHistory.length === 0
                ? <div className="empty-state" style={{ padding: 20 }}><div className="empty-state-desc">No history</div></div>
                : lead.statusHistory.map((h, i) => (
                  <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', fontSize: 12 }}>
                    <div className="dot" style={{ background: h.fromStatus ? 'var(--text-dim)' : 'var(--accent)' }} />
                    <span style={{ color: 'var(--text-muted)', flex: 1 }}>
                      {h.fromStatus ? `${h.fromStatus} → ` : 'Created as '}<strong style={{ color: 'var(--text)' }}>{h.toStatus}</strong>
                    </span>
                    <span style={{ color: 'var(--text-dim)' }}>{format(new Date(h.changedAt), 'MMM d')}</span>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
