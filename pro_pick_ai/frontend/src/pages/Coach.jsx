import { useEffect, useState, useMemo } from "react";
import { fetchPlayers } from "../api";
import { motion, AnimatePresence } from "framer-motion";
import { Search, SlidersHorizontal, Sun, CloudRain, Wind, AlertCircle, Target } from "lucide-react";

export default function Coach() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pitch, setPitch] = useState("Balanced");
  const [weather, setWeather] = useState("Sunny");
  const [role, setRole] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchPlayers().then((res) => {
      setPlayers(res);
      setLoading(false);
    });
  }, []);

  const scoredPlayers = useMemo(() => {
    if (!players.length) return [];
    
    return players.map(p => {
      let score = p.base_value || 8.0;
      let tags = [];
      let isRisky = false;
      
      // Heuristic Mock Scoring
      if (pitch === "Dusty" && p.role === "BOWL") {
        if (p.name.toLowerCase().includes("spin") || p.role === "BOWL") {
          score += 1.5;
          tags.push("Pitch Favorite");
        }
      }
      if (pitch === "Green" && p.role === "BOWL") {
        score += 1.2;
      }
      if (pitch === "Batting Paradise" && p.role === "BAT") {
        score += 1.5;
        tags.push("Run Fest Setup");
      }
      
      if (weather === "Rainy" && p.role === "BOWL") {
        isRisky = true;
      }
      
      if (weather === "Overcast" && p.role === "BOWL") {
        score += 1.0;
        tags.push("Swing Conditions");
      }
      
      if (score > 9.5) tags.push("Hot Pick");
      
      return { ...p, score, tags, isRisky };
    }).sort((a, b) => b.score - a.score);
  }, [players, pitch, weather]);

  const filtered = scoredPlayers.filter(p => {
    if (role !== "ALL" && p.role !== role) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-8 h-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
          <Target className="text-pitch-accent w-8 h-8" /> 
          Coach Dashboard
        </h2>
        <p className="text-slate-400 mt-2 text-sm max-w-2xl">
          Simulate match situations to identify optimal lineups. The model evaluates environmental variables against player profiles and historical consistency.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 pb-10">
        {/* Constraints Panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass p-6">
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
              Match Situation
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Pitch Condition</label>
                <select 
                  className="w-full bg-pitch-dark border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pitch-accent/50 transition-colors"
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                >
                  <option>Balanced</option>
                  <option>Dusty</option>
                  <option>Green</option>
                  <option>Batting Paradise</option>
                  <option>Slow / Sticky</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Weather Forecast</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Sunny", "Overcast", "Rainy"].map(w => (
                    <button
                      key={w}
                      onClick={() => setWeather(w)}
                      className={`py-2 rounded-lg text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                        weather === w 
                          ? "bg-pitch-accent/20 text-pitch-accent border border-pitch-accent/30" 
                          : "bg-pitch-dark text-slate-400 border border-transparent hover:bg-white/5"
                      }`}
                    >
                      {w === "Sunny" && <Sun className="w-4 h-4" />}
                      {w === "Overcast" && <Wind className="w-4 h-4" />}
                      {w === "Rainy" && <CloudRain className="w-4 h-4" />}
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Player Role</label>
                <select 
                  className="w-full bg-pitch-dark border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pitch-accent/50 transition-colors"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="ALL">All Roles</option>
                  <option value="BAT">Batter</option>
                  <option value="BOWL">Bowler</option>
                  <option value="ALLR">All-Rounder</option>
                  <option value="WK">Wicket Keeper</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-2xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
             <h4 className="text-white font-bold text-sm mb-2 flex items-center gap-2">
               <AlertCircle className="w-4 h-4 text-indigo-400" />
               AI Insight
             </h4>
             <p className="text-indigo-200/70 text-xs leading-relaxed">
               For {pitch.toLowerCase()} pitches with {weather.toLowerCase()} weather, historical data suggests prioritizing {pitch === 'Dusty' || pitch === 'Slow / Sticky' ? 'spinners and technically sound top-order batters' : 'pace bowlers who can exploit the conditions'}.
             </p>
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-8 flex flex-col h-[calc(100vh-200px)]">
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Search players..."
                className="w-full bg-pitch-card/40 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-pitch-accent transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="bg-pitch-card/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300">
              {filtered.length} Results
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4 auto-rows-max overflow-y-auto pr-2 pb-10 hide-scrollbar flex-1 relative">
            {loading ? (
              <div className="col-span-2 flex items-center justify-center p-20">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-pitch-accent border-t-transparent rounded-full" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="col-span-2 glass p-12 text-center text-slate-400">
                No players match these filters.
              </div>
            ) : (
              <AnimatePresence>
                {filtered.map((player) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    key={player.id}
                    className={`glass p-5 relative overflow-hidden group hover:border-pitch-accent/30 transition-colors ${player.isRisky ? 'border-amber-500/30' : ''}`}
                  >
                    {player.isRisky && (
                      <div className="absolute top-0 right-0 bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                        RISKY
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-bold text-white text-lg">{player.name}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded">{player.team}</span>
                          <span className="text-xs font-bold text-pitch-accent bg-pitch-accent/10 px-2 py-0.5 rounded">{player.role}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-black text-emerald-400">{player.score.toFixed(1)}</div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase">AI Rating</div>
                      </div>
                    </div>
                    
                    <div className="pt-3 border-t border-white/5 flex flex-wrap gap-2">
                       {player.tags.map(t => (
                         <span key={t} className="text-[10px] font-bold text-indigo-300 bg-indigo-500/10 px-2 py-1 rounded-md border border-indigo-500/20">
                           {t}
                         </span>
                       ))}
                       {player.tags.length === 0 && (
                         <span className="text-[10px] text-slate-500">Standard fit</span>
                       )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
