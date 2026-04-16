import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Scatter,
  ScatterChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { fetchPrediction } from "../api";
import PlayerPickCard from "../components/PlayerPickCard";

export default function Dashboard() {
  const { matchId } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [teamFilter, setTeamFilter] = useState("ALL");

  useEffect(() => {
    if (!matchId) return;
    fetchPrediction(matchId)
      .then(setData)
      .catch((e) => setErr(e.message));
  }, [matchId]);

  if (err) {
    return (
      <div className="glass p-6 text-red-400">
        {err}{" "}
        <Link to="/matches" className="text-cyan-400 underline">
          Pick another match
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="text-slate-500">Loading projections…</div>;
  }

  const allRanked = data?.all_ranked || [];
  const teams = ["ALL", ...new Set(allRanked.map((r) => r?.team).filter(Boolean))];
  const roles = ["ALL", ...new Set(allRanked.map((r) => r?.role).filter(Boolean))];

  const filteredRanked = allRanked.filter(
    (r) => r && (roleFilter === "ALL" || r.role === roleFilter) && (teamFilter === "ALL" || r.team === teamFilter)
  );

  const rankData = filteredRanked.slice(0, 12).map((r) => ({
    name: r?.name ? r.name.split(" ").pop() : "Unknown",
    pts: r?.predicted_points || 0
  }));

  const topPlayer = allRanked?.[0];
  const formTrend =
    topPlayer?.last5_form?.map((pts, i) => ({
      match: `M${i + 1}`,
      pts: pts || 0
    })) || [];

  const fi = data?.feature_importance || {};
  const fiData = Object.entries(fi).map(([name, v]) => ({ name, value: Number(v) || 0 }));
  
  const scatterData = filteredRanked.map((r) => ({
    x: r?.confidence_pct || 0,
    y: r?.predicted_points || 0,
    z: Math.max(4, 12 - (r?.rank || 0) / 2),
    name: r?.name || "Unknown",
  }));

  try {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase text-slate-500">Prediction dashboard</p>
            <h2 className="text-2xl font-bold text-white mt-1">Match #{data.match_id}</h2>
            <p className="text-slate-400 mt-1">
              {data.venue} · {data.pitch_type} conditions
            </p>
          </div>
          <Link to="/matches" className="text-cyan-400 text-sm hover:underline">
            Change match
          </Link>
        </div>

        {data.ml_model && (
          <div className="glass p-4 text-sm text-slate-300 flex flex-wrap gap-4 items-center">
            <span className="text-cyan-400 font-semibold">ML model</span>
            <span>{data.ml_model.type}</span>
            {data.ml_model.trained_on_samples != null && (
              <span>Train samples: {data.ml_model.trained_on_samples}</span>
            )}
            {data.ml_model.r2_holdout != null && <span>Holdout R²: {Number(data.ml_model.r2_holdout).toFixed(3)}</span>}
            {data.ml_model.trained_at && <span className="text-slate-500">Trained: {data.ml_model.trained_at}</span>}
          </div>
        )}

        {formTrend.length > 0 && (
          <section className="glass p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Form trend — {topPlayer?.name}</h3>
            <p className="text-slate-500 text-sm mb-4">Last 5 match fantasy (proxy series)</p>
            <div className="h-56 w-full">
              <ResponsiveContainer>
                <LineChart data={formTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="match" tick={{ fill: "#94a3b8" }} />
                  <YAxis tick={{ fill: "#94a3b8" }} />
                  <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
                  <Line type="monotone" dataKey="pts" stroke="#34d399" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {fiData.length > 0 && (
          <section className="glass p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Model feature importance</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer>
                <BarChart layout="vertical" data={fiData} margin={{ left: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" tick={{ fill: "#94a3b8" }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
                  <Bar dataKey="value" fill="#a78bfa" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section className="glass p-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <h3 className="text-lg font-semibold text-white mr-4">Predicted ranking (top players)</h3>
            <select
              className="bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
            >
              {teams.map((t) => (
                <option key={t} value={t}>
                  Team: {t}
                </option>
              ))}
            </select>
            <select
              className="bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  Role: {r}
                </option>
              ))}
            </select>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <BarChart data={rankData} margin={{ top: 8, right: 8, left: 0, bottom: 32 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{ background: "#151d32", border: "1px solid #334155" }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Bar dataKey="pts" fill="#22d3ee" radius={[4, 4, 0, 0]} name="Pred. points" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Confidence vs predicted points</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" dataKey="x" name="confidence" unit="%" tick={{ fill: "#94a3b8" }} />
                <YAxis type="number" dataKey="y" name="points" tick={{ fill: "#94a3b8" }} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
                <Scatter data={scatterData} fill="#34d399" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section>
          <h3 className="text-lg font-semibold text-white mb-4">Core picks</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <PlayerPickCard data={data.best_choice} highlight />
            <PlayerPickCard data={data.safe_choice} />
            <PlayerPickCard data={data.risky_choice} />
            <PlayerPickCard data={data.value_choice} />
          </div>
        </section>

        <section>
          <h3 className="text-lg font-semibold text-white mb-4">Captaincy & backups</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <PlayerPickCard data={data.captain_choice} highlight />
            <PlayerPickCard data={data.vice_captain_choice} />
          </div>
          <div className="grid md:grid-cols-3 gap-4 mt-4">
            {(data.backup_players || []).map((b) => (
              <PlayerPickCard key={b.player_id} data={b} />
            ))}
          </div>
        </section>
      </div>
    );
  } catch (renderErr) {
    return (
      <div className="glass p-6 text-red-500 font-mono text-sm whitespace-pre-wrap">
        <h2>Dashboard Render Crash</h2>
        {String(renderErr.stack || renderErr)}
      </div>
    );
  }
}
