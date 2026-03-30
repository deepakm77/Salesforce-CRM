import React, { useEffect, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import toast from 'react-hot-toast';
import { analyticsAPI } from '../utils/api';
import useAuthStore from '../store/authStore';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const chartDefaults = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#7b8399', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#7b8399', font: { size: 11 } } },
  },
};

export default function AnalyticsPage() {
  const [sourceData, setSourceData] = useState([]);
  const [teamData, setTeamData] = useState([]);
  const [winLoss, setWinLoss] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    const requests = [analyticsAPI.getSourcePerformance(), analyticsAPI.getWinLoss()];
    if (user.role !== 'SALES_REP') requests.push(analyticsAPI.getTeamPerformance());

    Promise.all(requests)
      .then(([src, wl, team]) => {
        setSourceData(src.data.data);
        setWinLoss(wl.data.data);
        if (team) setTeamData(team.data.data);
      })
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data } = await analyticsAPI.export('leads');
      const url = URL.createObjectURL(new Blob([data]));
      const a = document.createElement('a');
      a.href = url; a.download = 'leads-export.xlsx'; a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch { toast.error('Export failed'); }
    finally { setExporting(false); }
  };

  if (loading) return <div className="loading">Loading analytics...</div>;

  const COLORS = ['#6c8eff', '#3ecf8e', '#f26b6b', '#f5a623', '#a78bfa', '#38bdf8', '#ffb347'];

  const sourceChartData = {
    labels: sourceData.map(s => s.source.replace('_', ' ')),
    datasets: [
      { label: 'Total', data: sourceData.map(s => s.total), backgroundColor: COLORS.map(c => c + '33'), borderColor: COLORS, borderWidth: 1.5, borderRadius: 5 },
      { label: 'Won', data: sourceData.map(s => s.won), backgroundColor: '#3ecf8e33', borderColor: '#3ecf8e', borderWidth: 1.5, borderRadius: 5 },
    ],
  };

  const winLossChartData = winLoss ? {
    labels: ['Won', 'Lost'],
    datasets: [{ data: [winLoss.totalWon, winLoss.totalLost], backgroundColor: ['#3ecf8e', '#f26b6b'], borderWidth: 0 }],
  } : null;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          <div className="page-subtitle">Performance reports and insights</div>
        </div>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : '↓ Export to Excel'}
        </button>
      </div>

      {/* Source Performance */}
      <div className="card mb-4">
        <div className="card-header"><span className="card-title">Lead Source Performance</span></div>
        <div className="card-body">
          <div style={{ height: 220, marginBottom: 20 }}>
            <Bar data={sourceChartData} options={{ ...chartDefaults, plugins: { legend: { display: true, labels: { color: '#7b8399', font: { size: 11 } } } } }} />
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Source</th><th>Total</th><th>Won</th><th>Lost</th><th>Win Rate</th><th>Revenue</th></tr></thead>
              <tbody>
                {sourceData.map((s, i) => (
                  <tr key={s.source}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="dot" style={{ background: COLORS[i % COLORS.length] }} />{s.source.replace('_', ' ')}</div></td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{s.total}</td>
                    <td style={{ color: 'var(--green)', fontFamily: 'var(--font-mono)' }}>{s.won}</td>
                    <td style={{ color: 'var(--red)', fontFamily: 'var(--font-mono)' }}>{s.lost}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ height: 4, width: 80, background: 'var(--bg-3)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${s.winRate}%`, background: s.winRate >= 50 ? 'var(--green)' : 'var(--amber)' }} />
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{s.winRate}%</span>
                      </div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>${(s.revenue / 1000).toFixed(0)}k</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid-2 mb-4">
        {/* Win/Loss */}
        <div className="card">
          <div className="card-header"><span className="card-title">Win / Loss Analysis</span></div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <div style={{ width: 140, height: 140, flexShrink: 0 }}>
                {winLossChartData && <Doughnut data={winLossChartData} options={{ responsive: true, plugins: { legend: { display: false } }, cutout: '60%' }} />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>Won</div>
                    <div style={{ fontSize: 22, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--green)' }}>{winLoss?.totalWon || 0}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>Lost</div>
                    <div style={{ fontSize: 22, fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--red)' }}>{winLoss?.totalLost || 0}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Top loss reasons:</div>
                {winLoss?.lostReasons?.slice(0, 4).map(r => (
                  <div key={r.reason} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--red)' }}>{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Team Leaderboard */}
        {user.role !== 'SALES_REP' && (
          <div className="card">
            <div className="card-header"><span className="card-title">Team Leaderboard</span></div>
            <div className="card-body" style={{ padding: 0 }}>
              {teamData.slice(0, 6).map((member, i) => (
                <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderBottom: i < 5 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: i === 0 ? 'var(--amber)' : 'var(--text-dim)', width: 16, textAlign: 'center' }}>
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-glow)', border: '1px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--accent)', fontWeight: 600, flexShrink: 0 }}>
                    {member.name[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{member.wonLeads} won · {member.winRate}% rate</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', textAlign: 'right' }}>
                    ${(member.revenue / 1000).toFixed(0)}k
                  </div>
                </div>
              ))}
              {teamData.length === 0 && <div className="empty-state"><div className="empty-state-desc">No team data available</div></div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
