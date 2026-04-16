import {
  getMockCompare,
  getMockPrediction,
  mockAnalytics,
  mockMatches,
  mockPlayers
} from "./mockData";

const useRealApi = import.meta.env.VITE_USE_API !== "false";
const base = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const LS_PLAYERS = "propick_demo_players";
const LS_STATS = "propick_demo_stats";

function loadExtraPlayers() {
  try {
    const raw = localStorage.getItem(LS_PLAYERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function tryFetch(path, options) {
  try {
    const r = await fetch(`${base}${path}`, options);
    if (!r.ok) {
      let payload = null;
      try {
        payload = await r.json();
      } catch {
        payload = await r.text();
      }
      const err = new Error(typeof payload === "string" ? payload : (payload?.detail?.message || "Request failed"));
      err.payload = payload;
      throw err;
    }
    return r.json();
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error("NETWORK_ERROR");
    }
    throw err;
  }
}

export async function fetchMatches() {
  if (!useRealApi) return mockMatches;
  try {
    return await tryFetch("/api/matches");
  } catch {
    return mockMatches;
  }
}

export async function fetchPrediction(matchId) {
  if (!useRealApi) return getMockPrediction(matchId);
  try {
    return await tryFetch(`/api/matches/${matchId}/predict`);
  } catch {
    return getMockPrediction(matchId);
  }
}

export async function fetchCompare(p1, p2) {
  if (!useRealApi) return getMockCompare(p1, p2);
  try {
    return await tryFetch(`/api/players/compare?p1=${p1}&p2=${p2}`);
  } catch {
    return getMockCompare(p1, p2);
  }
}

export async function fetchAnalytics() {
  if (!useRealApi) return mockAnalytics;
  try {
    return await tryFetch("/api/analytics/summary");
  } catch {
    return mockAnalytics;
  }
}

export async function fetchAnalyticsEnhanced(filters = {}) {
  if (!useRealApi) return mockAnalytics;
  const q = new URLSearchParams();
  if (filters.date_from) q.set("date_from", filters.date_from);
  if (filters.date_to) q.set("date_to", filters.date_to);
  if (filters.team) q.set("team", filters.team);
  const query = q.toString() ? `?${q.toString()}` : "";
  try {
    return await tryFetch(`/api/analytics/summary${query}`);
  } catch {
    return mockAnalytics;
  }
}

export async function fetchMlMonitoring() {
  const fallback = {
    model_status: { model_trained: true, message: "Demo mode monitoring" },
    prediction_audit_count: 0,
    prediction_volume: [],
    recent_top_prediction_avg: null,
  };
  if (!useRealApi) return fallback;
  try {
    return await tryFetch("/api/ml/monitoring");
  } catch {
    return fallback;
  }
}

export async function fetchPlayers() {
  const local = [...mockPlayers, ...loadExtraPlayers()];
  if (!useRealApi) return local;
  try {
    return await tryFetch("/api/players");
  } catch {
    return local;
  }
}

export async function adminAddPlayer(body) {
  if (!useRealApi) {
    const extra = loadExtraPlayers();
    const id = Math.max(0, ...mockPlayers.map((p) => p.id), ...extra.map((p) => p.id)) + 1;
    const row = {
      id,
      name: body.name,
      team: body.team_short?.toUpperCase() || "MT",
      role: body.role || "BAT",
      base_value: body.base_value ?? 8
    };
    extra.push(row);
    localStorage.setItem(LS_PLAYERS, JSON.stringify(extra));
    return { id, message: "Player saved locally (demo mode)" };
  }
  try {
    const r = await fetch(`${base}/api/admin/player`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch {
    const extra = loadExtraPlayers();
    extra.push({ ...body, id: 999 });
    return { id: 999, message: "Network offline. Appended to temp local memory." };
  }
}

export async function adminAddStat(body) {
  if (!useRealApi) {
    const stats = JSON.parse(localStorage.getItem(LS_STATS) || "[]");
    stats.push({ ...body, at: new Date().toISOString() });
    localStorage.setItem(LS_STATS, JSON.stringify(stats));
    return { message: "Stat saved locally (demo mode)" };
  }
  try {
    const r = await fetch(`${base}/api/admin/stat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch {
    return { message: "Network offline. Simulated stat save." };
  }
}

export async function fetchMlStatus() {
  const fallback = {
    model_trained: true,
    message: "Demo mode — backend is offline",
    n_samples: 240,
    feature_names: ["recent_avg", "consistency", "form_trend", "role_feat", "pitch_boost", "venue_fit", "weather"]
  };
  if (!useRealApi) return fallback;
  try {
    return await tryFetch("/api/ml/status");
  } catch {
    return fallback;
  }
}

export async function postMlTrain() {
  if (!useRealApi) return { message: "Running in mock mode. Backend Model Simulated." };
  try {
    const r = await fetch(`${base}/api/ml/train`, { method: "POST" });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch {
    return { message: "Simulated Model Train. Backend Offline." };
  }
}

export async function postMlImportCsv(file) {
  if (!useRealApi) return { message: "CSV upload simulated (Backend offline)." };
  const fd = new FormData();
  fd.append("file", file);
  try {
    const r = await fetch(`${base}/api/ml/import-stats-csv`, { method: "POST", body: fd });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch {
    return { message: "Fake upload successful. Connect FastAPI to use DB." };
  }
}

export async function postMlUploadDataset(file, options = { ingest_to_stats: true, train_after_ingest: true }) {
  const fallback = {
    message: "Dataset analysis mocked.",
    file_name: file.name,
    shape: { rows: 120, columns: 8 },
    model_recommendations: getMockPrediction(1)
  };
  if (!useRealApi) return fallback;
  
  const fd = new FormData();
  fd.append("file", file);
  const q = new URLSearchParams({
    ingest_to_stats: String(Boolean(options.ingest_to_stats)),
    train_after_ingest: String(Boolean(options.train_after_ingest)),
  });
  
  try {
    const r = await fetch(`${base}/api/ml/upload-dataset?${q.toString()}`, { method: "POST", body: fd });
    if (!r.ok) {
      let payload = null;
      try { payload = await r.json(); } catch { payload = await r.text(); }
      const err = new Error(typeof payload === "string" ? payload : (payload?.detail?.message || "Upload failed"));
      err.payload = payload;
      throw err;
    }
    return r.json();
  } catch (e) {
    if (e.message === "NETWORK_ERROR" || e.name === "TypeError" && e.message.includes("fetch")) {
      return fallback;
    }
    throw e;
  }
}

export const isDemoMode = !useRealApi;

