/** Demo dataset — frontend runs standalone without FastAPI/PostgreSQL. */

const mkCard = (player_id, name, team, role, pts, conf, last5, pick_type, explanation) => ({
  pick_type,
  player_id,
  name,
  team,
  role,
  predicted_points: pts,
  confidence_pct: conf,
  last5_form: last5,
  explanation
});

const rankedBase = [
  { id: 1, name: "Rahul Sharma", team: "MT", role: "BAT", pts: 78.4, conf: 91, form: [52, 61, 44, 70, 68] },
  { id: 2, name: "Alex Morgan", team: "DS", role: "AR", pts: 74.1, conf: 86, form: [48, 55, 72, 63, 58] },
  { id: 3, name: "Chris Lee", team: "MT", role: "BOWL", pts: 69.8, conf: 84, form: [38, 42, 55, 48, 51] },
  { id: 4, name: "Sam Patel", team: "DS", role: "WK", pts: 66.2, conf: 79, form: [41, 39, 58, 52, 49] },
  { id: 5, name: "Jordan Blake", team: "MT", role: "BAT", pts: 64.5, conf: 82, form: [55, 48, 44, 61, 50] },
  { id: 6, name: "Taylor Kim", team: "DS", role: "BOWL", pts: 61.0, conf: 77, form: [33, 45, 41, 38, 44] },
  { id: 7, name: "Morgan Wells", team: "MT", role: "AR", pts: 58.3, conf: 74, form: [40, 36, 52, 48, 45] },
  { id: 8, name: "Casey Rivera", team: "DS", role: "BAT", pts: 55.9, conf: 71, form: [42, 38, 35, 50, 44] },
  { id: 9, name: "Jamie Fox", team: "MT", role: "BOWL", pts: 52.1, conf: 68, form: [28, 31, 36, 40, 33] },
  { id: 10, name: "Riley Chen", team: "DS", role: "BAT", pts: 49.6, conf: 65, form: [35, 32, 40, 38, 36] },
  { id: 11, name: "Quinn Davis", team: "MT", role: "WK", pts: 47.2, conf: 63, form: [30, 28, 35, 32, 31] },
  { id: 12, name: "Avery Singh", team: "DS", role: "AR", pts: 44.8, conf: 60, form: [25, 30, 28, 33, 29] }
];

function buildPrediction(matchId, venue, pitch) {
  const all_ranked = rankedBase.map((p, i) => ({
    player_id: p.id,
    name: p.name,
    team: p.team,
    role: p.role,
    predicted_points: Math.round((p.pts + (matchId % 2) * 2 - i * 0.3) * 10) / 10,
    confidence_pct: Math.min(96, p.conf - i),
    last5_form: p.form,
    rank: i + 1,
    std: [12, 8, 14, 7, 10][p.id % 5],
    value_score: p.pts / 8.5
  }));

  all_ranked.sort((a, b) => b.predicted_points - a.predicted_points);
  all_ranked.forEach((r, i) => {
    r.rank = i + 1;
    r.value_score = r.predicted_points / 8.5;
  });

  const [a0, a1, a2, ...rest] = all_ranked;
  const backups = rest.slice(0, 3);

  const card = (r, pick_type, text) =>
    mkCard(r.player_id, r.name, r.team, r.role, r.predicted_points, r.confidence_pct, r.last5_form, pick_type, text);

  const riskyRow = all_ranked.find((r) => r.std > 8) || a2;
  const valueRow = [...all_ranked].sort((x, y) => y.value_score - x.value_score)[0];

  return {
    match_id: Number(matchId),
    venue,
    pitch_type: pitch,
    best_choice: card(
      a0,
      "best",
      `Top projected output for this ${pitch} surface at ${venue}; strongest recent ceiling in the squad.`
    ),
    safe_choice: card(
      a1,
      "safe",
      "High floor from consistent last-5 returns; lower volatility than explosive differential picks."
    ),
    risky_choice: card(
      riskyRow,
      "risky",
      "Volatile recent scores but strong upside if conditions align — tournament-style differential."
    ),
    value_choice: card(
      valueRow,
      "value",
      "Best points-per-credit profile vs baseline salary proxy for this slate."
    ),
    captain_choice: card(
      a0,
      "captain",
      "Highest confidence projection — ideal 2x multiplier anchor for this fixture."
    ),
    vice_captain_choice: card(
      a1,
      "vice_captain",
      "Second-best composite score; dependable backup if captain pick underperforms."
    ),
    backup_players: backups.map((r, i) =>
      mkCard(
        r.player_id,
        r.name,
        r.team,
        r.role,
        r.predicted_points,
        r.confidence_pct,
        r.last5_form,
        "backup",
        `Backup option ${i + 1}: solid role clarity and matchup depth for your XI.`
      )
    ),
    all_ranked,
    feature_importance: {
      recent_avg: 0.28,
      consistency: 0.18,
      form_trend: 0.12,
      role_feat: 0.14,
      pitch_boost: 0.15,
      venue_fit: 0.08,
      weather: 0.05
    },
    ml_model: {
      type: "RandomForestRegressor (demo)",
      trained_on_samples: 240,
      trained_at: new Date().toISOString(),
      r2_holdout: 0.72,
      artifact_path: "(demo — enable API for real model file)",
      artifact_exists: false
    }
  };
}

export const mockMatches = [
  {
    id: 1,
    home_team: "Mumbai Titans",
    away_team: "Delhi Strikers",
    venue: "Wankhede Stadium",
    match_date: "2026-04-10",
    format: "T20",
    pitch_type: "batting"
  },
  {
    id: 2,
    home_team: "Chennai Kings",
    away_team: "Bangalore Royals",
    venue: "M. A. Chidambaram Stadium",
    match_date: "2026-04-12",
    format: "T20",
    pitch_type: "balanced"
  },
  {
    id: 3,
    home_team: "Delhi Strikers",
    away_team: "Bangalore Royals",
    venue: "Arun Jaitley Stadium",
    match_date: "2026-04-14",
    format: "T20",
    pitch_type: "bowling"
  }
];

export function getMockPrediction(matchId) {
  const m = mockMatches.find((x) => x.id === Number(matchId));
  if (!m) return buildPrediction(matchId, "Neutral venue", "balanced");
  return buildPrediction(m.id, m.venue, m.pitch_type);
}

export const mockPlayers = rankedBase.map((p) => ({
  id: p.id,
  name: p.name,
  team: p.team,
  role: p.role,
  base_value: 7.5 + (p.id % 5) * 0.4
}));

export const mockAnalytics = {
  total_players: mockPlayers.length,
  total_matches_scheduled: mockMatches.length,
  global_avg_fantasy: 48.6,
  team_averages: [
    { team: "MT", avg_fantasy: 52.1 },
    { team: "DS", avg_fantasy: 49.3 },
    { team: "CK", avg_fantasy: 46.8 },
    { team: "BR", avg_fantasy: 45.2 }
  ]
};

export function getMockCompare(p1, p2) {
  const a = mockPlayers.find((x) => x.id === Number(p1));
  const b = mockPlayers.find((x) => x.id === Number(p2));
  if (!a || !b) throw new Error("Select two valid players");
  const pred = (player, pts) => ({
    player_id: player.id,
    name: player.name,
    team: player.team,
    role: player.role,
    predicted_points: pts,
    confidence_pct: player.id === a.id ? 88 : 82,
    last5_form: rankedBase.find((r) => r.id === player.id)?.form || [40, 40, 40, 40, 40]
  });
  return [pred(a, 71.2), pred(b, 65.8)];
}
