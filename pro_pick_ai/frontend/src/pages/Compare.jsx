import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { fetchCompare, fetchPlayers } from "../api";

export default function Compare() {
  const [players, setPlayers] = useState([]);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    fetchPlayers().then(setPlayers).catch(() => {});
  }, []);

  const run = () => {
    if (!a || !b || a === b) return;
    setErr(null);
    fetchCompare(Number(a), Number(b))
      .then(setRows)
      .catch((e) => setErr(e.message));
  };

  const chartData =
    rows &&
    [
      { metric: "Pred. pts", a: rows[0].predicted_points, b: rows[1].predicted_points },
      { metric: "Confidence", a: rows[0].confidence_pct, b: rows[1].confidence_pct }
    ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Compare players</h2>
      <div className="glass p-6 flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="text-xs text-slate-500">Player A</label>
          <select
            className="mt-1 w-full bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-white"
            value={a}
            onChange={(e) => setA(e.target.value)}
          >
            <option value="">Select</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.team})
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 w-full">
          <label className="text-xs text-slate-500">Player B</label>
          <select
            className="mt-1 w-full bg-pitch-dark border border-white/15 rounded-lg px-3 py-2 text-white"
            value={b}
            onChange={(e) => setB(e.target.value)}
          >
            <option value="">Select</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.team})
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={run}
          className="px-6 py-2 rounded-xl bg-cyan-500 text-pitch-dark font-bold"
        >
          Compare
        </button>
      </div>
      {err && <p className="text-red-400">{err}</p>}
      {rows && (
        <>
          <div className="grid md:grid-cols-2 gap-4">
            {rows.map((r) => (
              <div key={r.player_id} className="glass p-5">
                <h3 className="text-xl font-bold text-white">{r.name}</h3>
                <p className="text-slate-400 text-sm">
                  {r.team} · {r.role}
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-slate-500">Pred. points</dt>
                  <dd className="text-emerald-400 font-bold">{r.predicted_points}</dd>
                  <dt className="text-slate-500">Confidence</dt>
                  <dd>{r.confidence_pct}%</dd>
                  <dt className="text-slate-500">Last 5</dt>
                  <dd className="text-slate-300">{r.last5_form.join(", ")}</dd>
                </dl>
              </div>
            ))}
          </div>
          <div className="glass p-6 h-80">
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="metric" tick={{ fill: "#94a3b8" }} />
                <YAxis tick={{ fill: "#94a3b8" }} />
                <Tooltip contentStyle={{ background: "#151d32", border: "1px solid #334155" }} />
                <Legend />
                <Bar dataKey="a" name={rows[0].name} fill="#22d3ee" />
                <Bar dataKey="b" name={rows[1].name} fill="#34d399" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
