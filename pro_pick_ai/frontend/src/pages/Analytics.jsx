import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { fetchAnalyticsEnhanced, fetchMlMonitoring } from "../api";

const COLORS = ["#22d3ee", "#34d399", "#a78bfa", "#fb923c", "#f472b6"];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [monitor, setMonitor] = useState(null);
  const [err, setErr] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [teamFilter, setTeamFilter] = useState("");

  const load = () => {
    fetchAnalyticsEnhanced({
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      team: teamFilter || undefined,
    })
      .then(setData)
      .catch((e) => setErr(e.message));
    fetchMlMonitoring().then(setMonitor).catch(() => setMonitor(null));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (err) {
    return <div className="text-red-400">{err}</div>;
  }
  if (!data) {
    return <div className="text-slate-500">Loading analytics…</div>;
  }

  const pieData = (data.team_averages || []).map((t) => ({ name: t.team, value: t.avg_fantasy }));
  const roleData = (data.role_averages || []).map((r) => ({ role: r.role, avg: r.avg_fantasy, samples: r.samples }));
  const topPlayers = (data.top_players || []).slice(0, 10).map((p) => ({
    name: p.name.length > 12 ? `${p.name.slice(0, 12)}...` : p.name,
    avg: p.avg_fantasy,
    team: p.team,
  }));
  const trend = (data.fantasy_trend || []).slice(-20).map((t) => ({
    date: t.date.slice(5),
    avg: t.avg_fantasy,
  }));
  const anomalies = data.anomaly_players || [];
  const monitorTrend = (monitor?.prediction_volume || []).slice(-20).map((x) => ({
    date: x.date.slice(5),
    count: x.count,
  }));

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold text-white">League analytics</h2>
      <div className="glass p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-slate-400 block mb-1">From date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-1">To date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-1">Team code</label>
          <input
            placeholder="MT / DS / CK / BR"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value.toUpperCase())}
            className="bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>
        <button type="button" onClick={load} className="px-4 py-2 rounded-lg bg-cyan-500 text-pitch-dark font-bold">
          Apply filters
        </button>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass p-5">
          <p className="text-slate-500 text-sm">Players</p>
          <p className="text-3xl font-bold text-white">{data.total_players}</p>
        </div>
        <div className="glass p-5">
          <p className="text-slate-500 text-sm">Scheduled matches</p>
          <p className="text-3xl font-bold text-white">{data.total_matches_scheduled}</p>
        </div>
        <div className="glass p-5">
          <p className="text-slate-500 text-sm">Global avg fantasy</p>
          <p className="text-3xl font-bold text-emerald-400">{data.global_avg_fantasy}</p>
        </div>
      </div>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Team comparison (avg fantasy)</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Role performance comparison</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={roleData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="role" tick={{ fill: "#94a3b8" }} />
              <YAxis tick={{ fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
              <Bar dataKey="avg" fill="#a78bfa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Fantasy trend over time</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
              <Line type="monotone" dataKey="avg" stroke="#22d3ee" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Top players by average fantasy</h3>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={topPlayers} margin={{ top: 8, right: 8, left: 0, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
              <YAxis tick={{ fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
              <Bar dataKey="avg" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Outlier & anomaly analysis</h3>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Outlier count</p>
            <p className="text-2xl font-bold text-amber-300">{data.outlier_summary?.count ?? 0}</p>
          </div>
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Lower bound</p>
            <p className="text-xl font-bold text-white">{data.outlier_summary?.lower_bound ?? "-"}</p>
          </div>
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Upper bound</p>
            <p className="text-xl font-bold text-white">{data.outlier_summary?.upper_bound ?? "-"}</p>
          </div>
        </div>
        <div className="max-h-64 overflow-auto border border-white/10 rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-white/5">
              <tr>
                <th className="text-left p-2">Player</th>
                <th className="text-left p-2">Team</th>
                <th className="text-left p-2">Role</th>
                <th className="text-left p-2">Fantasy</th>
                <th className="text-left p-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {anomalies.map((a, idx) => (
                <tr key={`${a.name}-${idx}`} className="border-t border-white/10">
                  <td className="p-2">{a.name}</td>
                  <td className="p-2">{a.team}</td>
                  <td className="p-2">{a.role}</td>
                  <td className="p-2 text-amber-300">{a.fantasy_points}</td>
                  <td className="p-2 text-slate-400">{a.match_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass p-6">
        <h3 className="text-lg font-semibold text-white mb-4">ML monitoring dashboard</h3>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Model trained</p>
            <p className="text-lg font-bold text-emerald-300">{monitor?.model_status?.model_trained ? "Yes" : "No"}</p>
          </div>
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Prediction audits</p>
            <p className="text-lg font-bold text-white">{monitor?.prediction_audit_count ?? 0}</p>
          </div>
          <div className="bg-pitch-dark/60 rounded-lg p-3">
            <p className="text-slate-500 text-xs">Recent top prediction avg</p>
            <p className="text-lg font-bold text-cyan-300">{monitor?.recent_top_prediction_avg ?? "-"}</p>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer>
            <LineChart data={monitorTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8" }} />
              <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
              <Line type="monotone" dataKey="count" stroke="#f472b6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
