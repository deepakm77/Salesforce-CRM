import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { leadsAPI, usersAPI } from '../utils/api';
import LeadModal from '../components/leads/LeadModal';

const StatusBadge = ({ status }) => <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
const ScorePill = ({ score }) => {
  const cls = score >= 70 ? 'score-high' : score >= 40 ? 'score-mid' : 'score-low';
  return <span className={`score-pill ${cls}`}>{score}</span>;
};

const STATUSES = ['NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST'];
const SOURCES = ['WEBSITE','REFERRAL','COLD_CALL','EMAIL_CAMPAIGN','SOCIAL_MEDIA','TRADE_SHOW','OTHER'];

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', source: '', search: '', sortBy: 'createdAt', sortOrder: 'desc' });
  const [showModal, setShowModal] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [users, setUsers] = useState([]);
  const fileRef = useRef();
  const navigate = useNavigate();

  const fetchLeads = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const { data } = await leadsAPI.getAll(params);
      setLeads(data.data);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load leads'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLeads(); }, [filters]);
  useEffect(() => { usersAPI.getAll().then(r => setUsers(r.data.data)); }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this lead?')) return;
    try { await leadsAPI.delete(id); toast.success('Lead deleted'); fetchLeads(); }
    catch { toast.error('Failed to delete'); }
  };

  const handleImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await leadsAPI.import(formData);
      const r = data.data;
      toast.success(`Imported: ${r.success} leads. Duplicates skipped: ${r.duplicates}. Failed: ${r.failed}`);
      fetchLeads();
    } catch { toast.error('Import failed'); }
    e.target.value = '';
  };

  const handleSaved = () => { setShowModal(false); setEditLead(null); fetchLeads(); };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Leads</div>
          <div className="page-subtitle">{pagination.total} total leads</div>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={handleImport} />
          <button className="btn btn-secondary" onClick={() => fileRef.current.click()}>↑ Import CSV/Excel</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Lead</button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input className="form-input" style={{ width: 220 }} placeholder="Search name, email, company..."
            value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
          <select className="form-input form-select" style={{ width: 160 }}
            value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="form-input form-select" style={{ width: 160 }}
            value={filters.source} onChange={e => setFilters(f => ({ ...f, source: e.target.value }))}>
            <option value="">All Sources</option>
            {SOURCES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="form-input form-select" style={{ width: 160 }}
            value={`${filters.sortBy}_${filters.sortOrder}`}
            onChange={e => { const [sortBy, sortOrder] = e.target.value.split('_'); setFilters(f => ({ ...f, sortBy, sortOrder })); }}>
            <option value="createdAt_desc">Newest First</option>
            <option value="createdAt_asc">Oldest First</option>
            <option value="leadScore_desc">Highest Score</option>
            <option value="leadScore_asc">Lowest Score</option>
            <option value="dealValue_desc">Highest Value</option>
          </select>
          {(filters.search || filters.status || filters.source) && (
            <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ status: '', source: '', search: '', sortBy: 'createdAt', sortOrder: 'desc' })}>
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name / Email</th><th>Company</th><th>Status</th>
                  <th>Score</th><th>Deal Value</th><th>Source</th><th>Assigned To</th><th></th>
                </tr>
              </thead>
              <tbody>
                {leads.map(lead => (
                  <tr key={lead.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/leads/${lead.id}`)}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{lead.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lead.email}</div>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{lead.company || '—'}</td>
                    <td><StatusBadge status={lead.status} /></td>
                    <td><ScorePill score={lead.leadScore} /></td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                      {lead.dealValue ? `$${lead.dealValue.toLocaleString()}` : '—'}
                    </td>
                    <td>
                      <span className="tag">{lead.source?.replace('_', ' ')}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{lead.assignedTo?.name || '—'}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button className="btn btn-ghost btn-sm btn-icon" title="Edit"
                          onClick={(e) => { e.stopPropagation(); setEditLead(lead); setShowModal(true); }}>
                          ✎
                        </button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Delete"
                          onClick={(e) => handleDelete(lead.id, e)}>✕</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {leads.length === 0 && (
                  <tr><td colSpan={8}>
                    <div className="empty-state">
                      <div className="empty-state-icon">📋</div>
                      <div className="empty-state-title">No leads found</div>
                      <div className="empty-state-desc">Try adjusting your filters or add a new lead</div>
                    </div>
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(page => (
              <button key={page} className={`btn btn-sm ${page === pagination.page ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => fetchLeads(page)}>{page}</button>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <LeadModal lead={editLead} users={users} onClose={() => { setShowModal(false); setEditLead(null); }} onSaved={handleSaved} />
      )}
    </div>
  );
}
