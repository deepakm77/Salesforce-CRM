import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { analyticsAPI } from '../utils/api';

const STAGE_COLORS = {
  NEW: '#6c8eff', CONTACTED: '#38bdf8', QUALIFIED: '#a78bfa',
  PROPOSAL: '#f5a623', NEGOTIATION: '#ffb347', WON: '#3ecf8e', LOST: '#f26b6b',
};

export default function PipelinePage() {
  const [pipeline, setPipeline] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getPipeline()
      .then(r => setPipeline(r.data.data))
      .catch(() => toast.error('Failed to load pipeline'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading pipeline...</div>;
  if (!pipeline) return null;

  const maxCount = Math.max(...pipeline.stages.map(s => s.count), 1);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Sales Pipeline</div>
          <div className="page-subtitle">Funnel visualization and stage analytics</div>
        </div>
      </div>

      {/* Funnel */}
      <div className="card mb-4">
        <div className="card-header"><span className="card-title">Pipeline Funnel</span></div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr 90px 100px 90px', gap: 10, marginBottom: 8, padding: '0 4px' }}>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Stage</span>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Volume</span>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Count</span>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Value</span>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Avg Days</span>
          </div>
          <div className="funnel-container">
            {pipeline.stages.map(stage => {
              const color = STAGE_COLORS[stage.status] || '#6c8eff';
              const pct = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
              return (
                <div key={stage.status} className="funnel-stage" style={{ gridTemplateColumns: '110px 1fr 90px 100px 90px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="dot" style={{ background: color }} />
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{stage.status}</span>
                  </div>
                  <div className="funnel-bar-wrap">
                    <div className="funnel-bar" style={{ width: `${pct}%`, background: color }} />
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text)' }}>{stage.count}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                    {stage.totalValue > 0 ? `$${(stage.totalValue / 1000).toFixed(0)}k` : '—'}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                    {stage.avgTimeInStage > 0 ? `${stage.avgTimeInStage}d` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Conversion Rates */}
      <div className="card mb-4">
        <div className="card-header"><span className="card-title">Stage Conversion Rates</span></div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {pipeline.conversions.map(conv => (
              <div key={`${conv.from}-${conv.to}`} style={{
                background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 18px', minWidth: 150, flex: 1,
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 6 }}>{conv.from} → {conv.to}</div>
                <div style={{ fontSize: 24, fontWeight: 600, fontFamily: 'var(--font-mono)', color: conv.rate >= 50 ? 'var(--green)' : conv.rate >= 25 ? 'var(--amber)' : 'var(--red)' }}>
                  {conv.rate}%
                </div>
                <div style={{ marginTop: 6, height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${conv.rate}%`, background: conv.rate >= 50 ? 'var(--green)' : conv.rate >= 25 ? 'var(--amber)' : 'var(--red)', borderRadius: 2, transition: 'width 0.6s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stage Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        {pipeline.stages.filter(s => !['LOST'].includes(s.status)).slice(0, 4).map(stage => {
          const color = STAGE_COLORS[stage.status];
          return (
            <div key={stage.status} className="card card-pad">
              <div style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>{stage.status}</div>
              <div style={{ fontSize: 26, fontWeight: 600, fontFamily: 'var(--font-mono)', color }}>{stage.count}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                {stage.totalValue > 0 ? `$${(stage.totalValue / 1000).toFixed(0)}k pipeline` : 'No value set'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
