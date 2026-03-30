import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { meetingsAPI } from '../utils/api';
import { format, isPast, isToday } from 'date-fns';

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');
  const navigate = useNavigate();

  useEffect(() => {
    meetingsAPI.getAll(filter === 'upcoming' ? { upcoming: true } : {})
      .then(r => setMeetings(r.data.data))
      .catch(() => toast.error('Failed to load meetings'))
      .finally(() => setLoading(false));
  }, [filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Cancel this meeting?')) return;
    try {
      await meetingsAPI.delete(id);
      toast.success('Meeting cancelled');
      setMeetings(prev => prev.filter(m => m.id !== id));
    } catch { toast.error('Failed to cancel'); }
  };

  const grouped = meetings.reduce((acc, m) => {
    const dateKey = format(new Date(m.startTime), 'yyyy-MM-dd');
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(m);
    return acc;
  }, {});

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Meetings</div>
          <div className="page-subtitle">{meetings.length} meetings</div>
        </div>
        <div className="tabs">
          <button className={`tab ${filter === 'upcoming' ? 'active' : ''}`} onClick={() => setFilter('upcoming')}>Upcoming</button>
          <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
        </div>
      </div>

      {loading ? <div className="loading">Loading...</div> : meetings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🗓️</div>
          <div className="empty-state-title">No meetings</div>
          <div className="empty-state-desc">Schedule meetings from lead detail pages</div>
        </div>
      ) : (
        <div>
          {Object.entries(grouped).sort().map(([dateKey, dayMeetings]) => {
            const date = new Date(dateKey);
            const isTodays = isToday(date);
            return (
              <div key={dateKey} className="mb-4">
                <div style={{ fontSize: 12, fontWeight: 600, color: isTodays ? 'var(--accent)' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isTodays && <span className="dot" style={{ background: 'var(--accent)' }} />}
                  {format(date, 'EEEE, MMMM d, yyyy')}
                  {isTodays && ' — Today'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {dayMeetings.map(m => {
                    const past = isPast(new Date(m.endTime));
                    return (
                      <div key={m.id} className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, opacity: past ? 0.7 : 1 }}>
                        <div style={{ textAlign: 'center', minWidth: 52 }}>
                          <div style={{ fontSize: 16, fontWeight: 600, fontFamily: 'var(--font-mono)', color: past ? 'var(--text-muted)' : 'var(--text)' }}>
                            {format(new Date(m.startTime), 'HH:mm')}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{format(new Date(m.endTime), 'HH:mm')}</div>
                        </div>
                        <div style={{ width: 3, height: 44, background: past ? 'var(--border)' : 'var(--accent)', borderRadius: 2, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 3 }}>{m.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 12 }}>
                            {m.lead && (
                              <button onClick={() => navigate(`/leads/${m.lead.id}`)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 12, padding: 0 }}>
                                {m.lead.name} {m.lead.company && `· ${m.lead.company}`}
                              </button>
                            )}
                            <span>{m.platform}</span>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          {m.meetingLink && (
                            <a href={m.meetingLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">Join</a>
                          )}
                          {past && <span className="badge" style={{ background: 'var(--bg-3)', color: 'var(--text-dim)' }}>Past</span>}
                          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(m.id)}>✕</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
