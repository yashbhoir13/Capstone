import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMatches } from "../api";
import { motion } from "framer-motion";
import { CalendarDays, MapPin, Swords } from "lucide-react";

export default function MatchSelect() {
  const [matches, setMatches] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    fetchMatches()
      .then(setMatches)
      .catch((e) => setErr(e.message));
  }, []);

  if (err) {
    return (
      <div className="glass p-6 text-red-400 border border-red-500/30 bg-red-500/10">
        {err}. Try again, or use demo mode (default — no backend needed).
      </div>
    );
  }

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const item = {
    hidden: { opacity: 0, scale: 0.95 },
    show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="mb-4 flex items-center gap-3">
        <CalendarDays className="w-8 h-8 text-pitch-accent" />
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Upcoming Fixtures</h2>
          <p className="text-slate-400 mt-1">Select a match to predict optimal lineups.</p>
        </div>
      </div>

      {matches.length === 0 && !err ? (
        <div className="flex justify-center p-20">
          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-8 h-8 border-2 border-pitch-accent border-t-transparent rounded-full" />
        </div>
      ) : (
        <motion.div variants={container} initial="hidden" animate="show" className="grid gap-5 lg:grid-cols-2">
          {matches.map((m) => (
            <motion.div key={m.id} variants={item}>
              <Link
                to={`/dashboard/${m.id}`}
                className="group glass p-6 hover:border-pitch-accent/50 block relative overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_rgba(56,189,248,0.15)] hover:-translate-y-1 bg-gradient-to-br from-pitch-card/80 to-pitch-card"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-[0.02] rounded-bl-full pointer-events-none group-hover:scale-110 transition-transform" />
                
                <div className="flex justify-between items-start mb-6 border-b border-white/5 pb-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded w-max">
                      {m.format}
                    </span>
                    <span className="text-xs text-slate-500 font-medium ml-1">
                      {m.pitch_type} Pitch
                    </span>
                  </div>
                  <span className="text-sm font-bold text-pitch-accent opacity-90">{m.match_date}</span>
                </div>
                
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 text-right">
                    <p className="text-2xl font-black text-white group-hover:text-pitch-accent transition-colors">
                      {m.home_team}
                    </p>
                  </div>
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center relative z-10 group-hover:border-pitch-accent/40 shadow-inner group-hover:shadow-[0_0_15px_rgba(56,189,248,0.3)] transition-all">
                    <Swords className="w-4 h-4 text-slate-400 group-hover:text-pitch-accent transition-colors" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-2xl font-black text-white group-hover:text-emerald-400 transition-colors">
                      {m.away_team}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 group-hover:text-slate-300 transition-colors">
                  <MapPin className="w-3.5 h-3.5" />
                  {m.venue}
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
