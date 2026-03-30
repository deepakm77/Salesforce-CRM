import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { analyticsAPI, leadsAPI } from '../utils/api';
import toast from 'react-hot-toast';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const StatusBadge = ({ status }) => <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
const ScorePill = ({ score }) => {
  const cls = score >= 70 ? 'score-high' : score >= 40 ? 'score-mid' : 'score-low';
  return <span className={`score-pill ${cls}`}>{score}</span>;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [pipeline, setPipeline] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      analyticsAPI.getSummary(),
      analyticsAPI.getPipeline(),
      leadsAPI.getAll({ limit: 8, sortBy: 'createdAt', sortOrder: 'desc' }),
    ]).then(([s, p, l]) => {
      setSummary(s.data.data);
      setPipeline(p.data.data);
      setRecentLeads(l.data.data);
    }).catch(() => toast.error('Failed to load dashboard')).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const pipelineChartData = pipeline ? {
    labels: pipeline.stages.map(s => s.status),
    datasets: [{
      label: 'Leads',
      data: pipeline.stages.map(s => s.count),
      backgroundColor: ['#6c8eff33','#38bdf833','#a78bfa33','#f5a62333','#f5a62344','#3ecf8e33','#f26b6b33'],
      borderColor: ['#6c8eff','#38bdf8','#a78bfa','#f5a623','#ffb347','#3ecf8e','#f26b6b'],
      borderWidth: 1.5,
      borderRadius: 6,
    }],
  } : null;

  const sourceData = summary ? {
    labels: ['Website', 'Referral', 'Cold Call', 'Email', 'Social', 'Trade Show'],
    datasets: [{
      data: [28, 22, 15, 18, 10, 7],
      backgroundColor: ['#6c8eff','#3ecf8e','#f26b6b','#f5a623','#a78bfa','#38bdf8'],
      borderWidth: 0,
    }],
  } : null;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Your sales overview at a glance</div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/leads')}>+ New Lead</button>
      </div>

      {summary && (
        <div className="stat-grid mb-6">
          {[
            { label: 'Total Leads', value: summary.totalLeads, change: `${summary.monthGrowth}%`, up: summary.monthGrowth >= 0, accent: '#6c8eff' },
            { label: 'Won This Month', value: summary.wonThisMonth, change: `vs ${summary.wonLastMonth} last mo`, up: summary.wonThisMonth >= summary.wonLastMonth, accent: '#3ecf8e' },
            { label: 'Win Rate', value: `${summary.winRate}%`, change: 'of closed deals', up: summary.winRate > 50, accent: '#a78bfa' },
            { label: 'Revenue', value: `$${(summary.totalRevenue / 1000).toFixed(0)}k`, change: 'total closed', up: true, accent: '#f5a623' },
          ].map(stat => (
            <div key={stat.label} className="stat-card" style={{ '--card-accent': stat.accent }}>
              <div className="stat-label">{stat.label}</div>
              <div className="stat-value" style={{ color: stat.accent }}>{stat.value}</div>
              <div className={`stat-change ${stat.up ? 'up' : 'down'}`}>
                <span>{stat.up ? '↑' : '↓'}</span> {stat.change}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid-2 mb-6">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pipeline by Stage</span>
          </div>
          <div className="card-body" style={{ height: 220 }}>
            {pipelineChartData && (
              <Bar data={pipelineChartData} options={{
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#7b8399', font: { size: 11 } } },
                  y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#7b8399', font: { size: 11 } } },
                },
              }} />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Lead Sources</span></div>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 20, height: 220 }}>
            <div style={{ width: 140, flexShrink: 0 }}>
              {sourceData && <Doughnut data={sourceData} options={{ responsive: true, plugins: { legend: { display: false } }, cutout: '65%' }} />}
            </div>
            <div style={{ flex: 1 }}>
              {['Website', 'Referral', 'Cold Call', 'Email', 'Social', 'Trade Show'].map((src, i) => {
                const colors = ['#6c8eff','#3ecf8e','#f26b6b','#f5a623','#a78bfa','#38bdf8'];
                const pcts = [28, 22, 15, 18, 10, 7];
                return (
                  <div key={src} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <div className="dot" style={{ background: colors[i] }} />
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1 }}>{src}</span>
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{pcts[i]}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Leads</span>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/leads')}>View all →</button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th><th>Company</th><th>Status</th><th>Score</th><th>Source</th><th>Assigned To</th>
              </tr>
            </thead>
            <tbody>
              {recentLeads.map(lead => (
                <tr key={lead.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/leads/${lead.id}`)}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{lead.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lead.email}</div>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{lead.company || '—'}</td>
                  <td><StatusBadge status={lead.status} /></td>
                  <td><ScorePill score={lead.leadScore} /></td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lead.source?.replace('_', ' ')}</td>
                  <td style={{ fontSize: 12 }}>{lead.assignedTo?.name || '—'}</td>
                </tr>
              ))}
              {recentLeads.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30 }}>No leads yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
