import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { leadsAPI } from '../utils/api';

const STAGES = [
  { key: 'NEW', label: 'New', color: '#6c8eff' },
  { key: 'CONTACTED', label: 'Contacted', color: '#38bdf8' },
  { key: 'QUALIFIED', label: 'Qualified', color: '#a78bfa' },
  { key: 'PROPOSAL', label: 'Proposal', color: '#f5a623' },
  { key: 'NEGOTIATION', label: 'Negotiation', color: '#ffb347' },
  { key: 'WON', label: 'Won', color: '#3ecf8e' },
  { key: 'LOST', label: 'Lost', color: '#f26b6b' },
];

const ScorePill = ({ score }) => {
  const cls = score >= 70 ? 'score-high' : score >= 40 ? 'score-mid' : 'score-low';
  return <span className={`score-pill ${cls}`}>{score}</span>;
};

export default function KanbanPage() {
  const [columns, setColumns] = useState({});
  const [loading, setLoading] = useState(true);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    leadsAPI.getKanban()
      .then(r => { setColumns(r.data.data); })
      .catch(() => toast.error('Failed to load kanban'))
      .finally(() => setLoading(false));
  }, []);

  const handleDragStart = (e, lead, fromStatus) => {
    setDragging({ lead, fromStatus });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e, toStatus) => {
    e.preventDefault();
    if (!dragging || dragging.fromStatus === toStatus) { setDragging(null); setDragOver(null); return; }

    const { lead, fromStatus } = dragging;
    // Optimistic update
    setColumns(prev => {
      const next = { ...prev };
      next[fromStatus] = prev[fromStatus].filter(l => l.id !== lead.id);
      next[toStatus] = [{ ...lead, status: toStatus }, ...(prev[toStatus] || [])];
      return next;
    });
    setDragging(null); setDragOver(null);

    try {
      await leadsAPI.updateStatus(lead.id, toStatus);
      toast.success(`Moved to ${toStatus}`);
    } catch {
      toast.error('Failed to update status');
      // Revert
      setColumns(prev => {
        const next = { ...prev };
        next[toStatus] = prev[toStatus].filter(l => l.id !== lead.id);
        next[fromStatus] = [lead, ...(prev[fromStatus] || [])];
        return next;
      });
    }
  };

  if (loading) return <div className="loading">Loading kanban...</div>;

  return (
    <div className="page" style={{ paddingBottom: 0 }}>
      <div className="page-header">
        <div>
          <div className="page-title">Kanban Board</div>
          <div className="page-subtitle">Drag and drop leads between stages</div>
        </div>
      </div>

      <div className="kanban-board">
        {STAGES.map(stage => {
          const leads = columns[stage.key] || [];
          const isOver = dragOver === stage.key;
          return (
            <div key={stage.key} className="kanban-col"
              onDragOver={e => { e.preventDefault(); setDragOver(stage.key); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={e => handleDrop(e, stage.key)}>
              <div className="kanban-col-header" style={{ background: `${stage.color}20`, borderLeft: `3px solid ${stage.color}` }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: stage.color }}>{stage.label}</span>
                <span style={{ fontSize: 11, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>{leads.length}</span>
              </div>
              <div className="kanban-col-body" style={{ border: isOver ? `1px dashed ${stage.color}` : undefined, borderTop: 'none', background: isOver ? `${stage.color}08` : undefined }}>
                {leads.map(lead => (
                  <div key={lead.id} className="kanban-card"
                    draggable
                    onDragStart={e => handleDragStart(e, lead, stage.key)}
                    onClick={() => navigate(`/leads/${lead.id}`)}>
                    <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 4 }}>{lead.name}</div>
                    {lead.company && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>{lead.company}</div>}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <ScorePill score={lead.leadScore} />
                      {lead.dealValue && (
                        <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                          ${(lead.dealValue / 1000).toFixed(0)}k
                        </span>
                      )}
                    </div>
                    {lead.assignedTo && (
                      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--accent-glow)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: 'var(--accent)', fontWeight: 600 }}>
                          {lead.assignedTo.name[0]}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{lead.assignedTo.name}</span>
                      </div>
                    )}
                  </div>
                ))}
                {leads.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--text-dim)', fontSize: 12 }}>
                    Drop here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
