import { NavLink, Outlet, useLocation } from "react-router-dom";
import { isDemoMode } from "../api";
import { motion, AnimatePresence } from "framer-motion";
import { Home, CalendarDays, LayoutDashboard, Target, GitCompare, LineChart, Database } from "lucide-react";

export default function Layout() {
  const location = useLocation();

  const navItems = [
    { to: "/", icon: Home, label: "Overview", exact: true },
    { to: "/matches", icon: CalendarDays, label: "Matches" },
    { to: "/dashboard", icon: LayoutDashboard, label: "Match Dashboard" },
    { to: "/coach", icon: Target, label: "Coach View" },
    { to: "/compare", icon: GitCompare, label: "Compare" },
    { to: "/analytics", icon: LineChart, label: "Analytics" },
    { to: "/data-hub", icon: Database, label: "Data Hub" },
  ];

  return (
    <div className="flex bg-pitch-dark min-h-screen text-slate-200 overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 flex-shrink-0 bg-pitch-card/50 backdrop-blur-xl border-r border-white/5 flex flex-col z-50">
        <div className="p-6 pb-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pitch-accent to-emerald-500 shadow-[0_0_15px_rgba(56,189,248,0.4)] flex items-center justify-center font-bold text-pitch-dark text-lg">
              P
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">ProPick AI</h1>
              <p className="text-[10px] text-pitch-accent uppercase font-bold tracking-wider">Player Projection</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 py-8 px-4 space-y-2 overflow-y-auto hide-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 relative ${
                  isActive
                    ? "bg-pitch-accent/10 text-white shadow-[inset_0_0_20px_rgba(56,189,248,0.1)]"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`w-5 h-5 ${isActive ? "text-pitch-accent" : "text-slate-500"}`} strokeWidth={isActive ? 2.5 : 2} />
                  <span className="z-10">{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 w-1 h-8 bg-pitch-accent rounded-r-full"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 mt-auto">
          {isDemoMode && (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-200/80 rounded-xl p-3 text-[11px] leading-tight text-center">
              <span className="block font-bold text-amber-400 mb-1">Demo Mode</span>
              Data is local. Set VITE_USE_API=true to connect FastAPI.
            </div>
          )}
          <p className="text-center text-slate-600 text-xs mt-4 mb-2">ProPick AI &copy; 2026</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative h-screen overflow-y-auto hide-scrollbar bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-pitch-card/60 via-pitch-dark to-pitch-dark">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="w-full max-w-7xl mx-auto p-8 lg:p-12"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
