import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, Target, TrendingUp, Zap, ChevronRight, LayoutDashboard, Database } from "lucide-react";

export default function Home() {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="space-y-16 pb-12 relative">
      {/* Background ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[400px] bg-pitch-accent/20 blur-[120px] rounded-full pointer-events-none -z-10" />

      <motion.section 
        variants={container} 
        initial="hidden" 
        animate="show" 
        className="text-center max-w-4xl mx-auto space-y-8 pt-12 lg:pt-20"
      >
        <motion.div variants={item} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-pitch-accent/30 bg-pitch-accent/10 text-pitch-accent text-xs font-bold tracking-widest uppercase">
          <Zap className="w-4 h-4" /> Next-Gen AI Predictions
        </motion.div>
        
        <motion.h2 variants={item} className="text-5xl sm:text-7xl font-black text-white leading-[1.1] tracking-tight">
          Pick smarter.<br/>
          Dominate the <span className="text-transparent bg-clip-text bg-gradient-to-r from-pitch-accent via-emerald-400 to-pitch-accent animate-[pulse_8s_ease-in-out_infinite]">leaderboard.</span>
        </motion.h2>
        
        <motion.p variants={item} className="text-slate-400 text-lg sm:text-xl font-medium max-w-2xl mx-auto leading-relaxed">
          Leverage Random Forest modeling to analyze historical form, consistency, venue fit, and pitch conditions. Get actionable insights instantly.
        </motion.p>
        
        <motion.div variants={item} className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
          <Link
            to="/matches"
            className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-pitch-accent to-emerald-500 text-pitch-dark font-black tracking-wide shadow-[0_0_40px_rgba(56,189,248,0.3)] hover:shadow-[0_0_60px_rgba(56,189,248,0.5)] hover:scale-105 transition-all duration-300"
          >
            Match Dashboard
            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            <div className="absolute inset-0 bg-white/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
          <Link
            to="/coach"
            className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl border border-white/10 bg-white/5 text-white font-bold hover:bg-white/10 hover:border-white/20 transition-all duration-300"
          >
            Coach View
            <Target className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
          </Link>
        </motion.div>
      </motion.section>

      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
        className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 pt-10"
      >
        {[
          { t: "Predictive Analytics", d: "Rolling 5-game vectors analyzed globally.", i: TrendingUp, c: "text-pitch-accent" },
          { t: "Situational Filtering", d: "Adapt constraints like pitch or weather live.", i: Target, c: "text-emerald-400" },
          { t: "Multiple Dashboards", d: "Tailored views for coaches, analysts & fans.", i: LayoutDashboard, c: "text-indigo-400" },
          { t: "Real-time Training", d: "Ingest CSV datasets and retrain on the fly.", i: Database, c: "text-amber-400" }
        ].map((x, idx) => (
          <div key={x.t} className="glass p-6 group hover:translate-y--2 hover-glow relative overflow-hidden transition-all duration-300 transform hover:-translate-y-2">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-current opacity-10 rounded-bl-[100px] -z-10 ${x.c}`} />
            <x.i className={`w-8 h-8 mb-4 ${x.c}`} />
            <h3 className="font-bold text-white mb-2 text-lg">{x.t}</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{x.d}</p>
          </div>
        ))}
      </motion.section>
    </div>
  );
}
