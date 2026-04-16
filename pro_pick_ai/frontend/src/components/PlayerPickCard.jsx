import { motion } from "framer-motion";
import { Star, ShieldAlert, Sparkles, TrendingUp, Anchor, ShieldCheck } from "lucide-react";

const config = {
  best: { label: "Best choice", color: "text-pitch-accent", bg: "bg-pitch-accent/10", border: "border-pitch-accent/30", icon: Star, glow: "hover:shadow-[0_0_25px_rgba(56,189,248,0.3)]" },
  safe: { label: "Safe choice", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30", icon: ShieldCheck, glow: "hover:shadow-[0_0_25px_rgba(52,211,153,0.3)]" },
  risky: { label: "Risky choice", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30", icon: ShieldAlert, glow: "hover:shadow-[0_0_25px_rgba(251,191,36,0.3)]" },
  value: { label: "Value choice", color: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/30", icon: TrendingUp, glow: "hover:shadow-[0_0_25px_rgba(129,140,248,0.3)]" },
  captain: { label: "Captain", color: "text-fuchsia-400", bg: "bg-fuchsia-500/10", border: "border-fuchsia-500/30", icon: Sparkles, glow: "hover:shadow-[0_0_25px_rgba(232,121,249,0.3)]" },
  vice_captain: { label: "Vice-captain", color: "text-pink-400", bg: "bg-pink-500/10", border: "border-pink-500/30", icon: Anchor, glow: "hover:shadow-[0_0_25px_rgba(244,114,182,0.3)]" },
  backup: { label: "Backup", color: "text-slate-400", bg: "bg-slate-500/10", border: "border-slate-500/30", icon: null, glow: "hover:shadow-[0_0_15px_rgba(148,163,184,0.2)]" }
};

export default function PlayerPickCard({ data, highlight }) {
  if (!data) return null;
  const typeConfig = config[data.pick_type] || config.backup;
  const Icon = typeConfig.icon;

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`glass p-5 flex flex-col gap-4 relative overflow-hidden group transition-all duration-300 ${typeConfig.glow} ${highlight ? `ring-1 ring-offset-2 ring-offset-pitch-dark ${typeConfig.border}` : ""}`}
    >
      <div className={`absolute top-0 right-0 w-32 h-32 opacity-10 rounded-bl-full pointer-events-none transition-transform group-hover:scale-110 ${typeConfig.bg}`} />

      <div className="flex justify-between items-start gap-2 relative z-10">
        <div>
          <div className={`flex items-center gap-1.5 text-xs uppercase tracking-wider font-bold mb-1 ${typeConfig.color}`}>
            {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={3} />}
            {typeConfig.label}
          </div>
          <h3 className="text-xl font-bold text-white leading-none mb-1 group-hover:text-pitch-accent transition-colors">{data.name}</h3>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide">
            {data.team} <span className="opacity-50">|</span> {data.role}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-black tracking-tight ${typeConfig.color}`}>{data.predicted_points}</div>
          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mt-0.5">Pred. Pts</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs font-medium relative z-10">
        <div className="px-2.5 py-1 rounded bg-black/20 border border-white/5 flex items-center gap-1.5">
          <span className="text-slate-400">Confidence</span>
          <span className={`${typeConfig.color} font-bold`}>{data.confidence_pct}%</span>
        </div>
        <div className="px-2.5 py-1 rounded bg-black/20 border border-white/5 flex items-center gap-1.5 overflow-hidden">
          <span className="text-slate-400">Form</span>
          <span className="text-slate-200">
            {data.last5_form?.length > 0 ? (
              <span className="flex items-end gap-0.5 h-3 opacity-80">
                {data.last5_form.map((val, i) => (
                  <span key={i} className={`w-1 rounded-t-sm ${typeConfig.bg.replace('/10', '/70')}`} style={{ height: `${Math.max(20, (val / 100) * 100)}%` }} />
                ))}
              </span>
            ) : "—"}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-400 leading-relaxed border-t border-white/5 pt-3 relative z-10 font-medium">
        {data.explanation}
      </p>
    </motion.div>
  );
}
