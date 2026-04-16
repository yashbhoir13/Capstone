import { useEffect, useState } from "react";
import {
  adminAddPlayer,
  adminAddStat,
  fetchMlStatus,
  postMlImportCsv,
  postMlTrain,
  postMlUploadDataset,
} from "../api";
import { Database, UploadCloud, BrainCircuit, Activity, FileSpreadsheet, ServerCog, UserPlus, FileBarChart, AlertCircle, Settings, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import PlayerPickCard from "../components/PlayerPickCard";

export default function DataHub() {
  const [mlStatus, setMlStatus] = useState(null);
  const [activeTab, setActiveTab] = useState("model");
  const [msg, setMsg] = useState("");

  const [datasetMsg, setDatasetMsg] = useState("");
  const [datasetAnalysis, setDatasetAnalysis] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    fetchMlStatus().then(setMlStatus).catch(() => setMlStatus({ model_trained: false }));
  }, []);

  const handleUploadDataset = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setDatasetMsg("Analyzing and ingesting...");
    setLoading(true);
    try {
      const r = await postMlUploadDataset(f, { ingest_to_stats: true, train_after_ingest: true });
      setDatasetMsg(`Success: ${r.file_name} uploaded & trained.`);
      setDatasetAnalysis(r);
      setValidationErrors(r?.validation?.errors || []);
      fetchMlStatus().then(setMlStatus);
    } catch (x) {
      const payload = x?.payload;
      const val = payload?.detail?.validation;
      if (val) {
        setValidationErrors(val.errors || []);
        setDatasetMsg(payload?.detail?.message || "Validation failed.");
      } else {
        setValidationErrors([]);
        setDatasetMsg(String(x));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTrain = async () => {
    setMsg("Training model on server...");
    try {
      const r = await postMlTrain();
      setMsg(r.message || "Training triggered.");
      fetchMlStatus().then(setMlStatus);
    } catch (x) {
      setMsg("Error: " + String(x));
    }
  };

  return (
    <div className="space-y-8 h-full flex flex-col pb-10">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Database className="text-pitch-accent w-8 h-8" />
            Data Hub
          </h2>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Ingest match data, evaluate feature importance, and retrain the <strong>Random Forest</strong> models.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-pitch-card/50 rounded-xl max-w-fit w-full">
        <button
          onClick={() => setActiveTab("model")}
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "model" ? "bg-pitch-accent/20 text-white shadow-[0_0_15px_rgba(56,189,248,0.2)]" : "text-slate-400 hover:text-white"
          }`}
        >
          <BrainCircuit className="w-4 h-4" /> ML Operations
        </button>
        <button
          onClick={() => setActiveTab("upload")}
          className={`flex-1 flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all ${
            activeTab === "upload" ? "bg-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.2)]" : "text-slate-400 hover:text-white"
          }`}
        >
          <UploadCloud className="w-4 h-4" /> Upload Dataset
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "model" && (
          <motion.div
            key="model"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1 space-y-6"
          >
            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass p-6">
                <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
                  <Activity className="w-5 h-5 text-pitch-accent" />
                  Model Status
                </h3>
                {mlStatus ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-white/5 py-3 px-4 rounded-xl border border-white/5">
                      <span className="text-sm font-semibold text-slate-300">Trained State</span>
                      {mlStatus.model_trained ? (
                        <span className="text-xs font-bold px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-md">LIVE / READY</span>
                      ) : (
                        <span className="text-xs font-bold px-2 py-1 bg-amber-500/20 text-amber-400 rounded-md">UNTRAINED</span>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-center bg-white/5 py-3 px-4 rounded-xl border border-white/5">
                      <span className="text-sm font-semibold text-slate-300">Samples Trained</span>
                      <span className="text-sm font-black text-white">{mlStatus.n_samples ?? "N/A"} rows</span>
                    </div>

                    <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                      <span className="text-xs font-bold text-slate-400 block mb-2 uppercase">Features in Vector</span>
                      <div className="flex flex-wrap gap-2">
                        {(mlStatus.feature_names || []).map(f => (
                          <span key={f} className="text-[10px] bg-pitch-dark text-slate-300 px-2 py-1 rounded border border-white/10">{f}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm">Loading status...</p>
                 )}
                 <div className="mt-8 pt-6 border-t border-white/10 border-dashed">
                   <button
                     onClick={handleTrain}
                     className="w-full flex justify-center items-center gap-2 px-4 py-3 rounded-xl bg-pitch-accent/20 hover:bg-pitch-accent/30 text-pitch-accent font-bold border border-pitch-accent/30 transition-all hover-glow"
                   >
                     <ServerCog className="w-5 h-5" /> 
                     Force Retrain Model
                   </button>
                   {msg && <p className="mt-4 text-xs font-mono text-center text-emerald-400">{msg}</p>}
                 </div>
              </div>

              <div className="glass p-6 text-slate-400 text-sm leading-relaxed space-y-4">
                <h3 className="text-lg font-bold text-white mb-2">How it works</h3>
                <p>
                  ProPick AI uses a <strong>Random Forest Regressor</strong> internally. When you upload a dataset, it transforms standard stats into rolling 5-match form vectors to predict fantasy points for the next match.
                </p>
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-200 text-xs">
                  <strong>Demo Mode Context:</strong> If <code className="bg-pitch-dark px-1 py-0.5 rounded">VITE_USE_API=false</code> is set, model operations run locally and won't actually hit the Python ML server. Make sure your FastAPI backend is running for true analytics.
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === "upload" && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex-1 space-y-6"
          >
            <div className={`glass p-8 border-dashed border-2 transition-colors relative overflow-hidden group ${loading ? "border-cyan-500 bg-cyan-900/20" : "border-slate-600 hover:border-pitch-accent/50 bg-pitch-card/30"}`}>
              {loading && (
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-cyan-300 font-semibold animate-pulse">Running ML Analysis Pipeline...</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-pitch-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <div className="flex flex-col items-center justify-center text-center">
                <FileSpreadsheet className="w-16 h-16 text-slate-500 group-hover:text-pitch-accent transition-colors mb-6" />
                <h3 className="text-xl font-bold text-white mb-2">Upload Match Dataset (CSV)</h3>
                <p className="text-slate-400 text-sm max-w-lg mb-8">
                  Drag and drop your dataset here, or click to browse. The file must include <code className="text-pitch-accent">player_id</code> and <code className="text-pitch-accent">fantasy_points</code> across matches. It will be analyzed and automatically ingested to retrain.
                </p>
                <label className="relative px-8 py-3 rounded-xl bg-white text-pitch-dark font-bold shadow-lg cursor-pointer hover:bg-slate-200 transition-colors">
                  <span>Browse Files</span>
                  <input
                    type="file"
                    accept=".csv"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleUploadDataset}
                    disabled={loading}
                  />
                </label>
              </div>
            </div>

            {datasetMsg && (
              <div className="p-4 rounded-xl bg-pitch-dark/80 border border-white/10 text-sm font-mono text-cyan-300 shadow-inner">
                &gt; {datasetMsg}
              </div>
            )}

            {validationErrors.length > 0 && (
              <div className="p-5 rounded-xl border border-red-500/30 bg-red-500/10">
                <h4 className="text-red-400 font-bold mb-3 flex items-center gap-2"><AlertCircle className="w-5 h-5"/> Validation Errors</h4>
                <div className="space-y-3">
                  {validationErrors.map((err, idx) => (
                    <div key={`err-${idx}`} className="text-xs text-red-200 bg-black/20 p-3 rounded-lg">
                      <p className="font-semibold text-red-300">{err.column ? `Column [${err.column}]: ` : ""}{err.message}</p>
                      {err.invalid_count != null && <p className="mt-1">Invalid rows: {err.invalid_count}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {datasetAnalysis && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-6">
                <div className={`p-4 rounded-lg flex items-center justify-between border ${datasetAnalysis.validation?.valid ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-amber-900/20 border-amber-500/30'}`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${datasetAnalysis.validation?.valid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {datasetAnalysis.validation?.valid ? <CheckCircle className="w-5 h-5"/> : <AlertCircle className="w-5 h-5"/>}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">Validation {datasetAnalysis.validation?.valid ? 'Passed' : 'Warnings'}</h3>
                      <p className="text-sm text-slate-400">{datasetAnalysis.validation?.valid ? 'Dataset perfectly matches schema.' : 'Dataset processed with minor issues.'}</p>
                    </div>
                  </div>
                  <span className="text-xs uppercase tracking-wider font-bold bg-black/30 px-3 py-1 rounded text-slate-300">{datasetAnalysis.file_name}</span>
                </div>
                
                {datasetAnalysis.analysis && (
                  <div className="grid md:grid-cols-3 gap-4">
                     <div className="glass p-5 flex flex-col justify-center items-center text-center">
                        <Database className="w-8 h-8 text-cyan-400 mb-2 opacity-80" />
                        <div className="text-2xl font-bold text-white">{datasetAnalysis.analysis.shape?.rows} <span className="text-sm font-normal text-slate-400">rows</span></div>
                        <div className="text-xs uppercase tracking-widest text-slate-500 mt-1">Processed</div>
                     </div>
                     <div className="glass p-5 flex flex-col justify-center items-center text-center">
                        <Activity className="w-8 h-8 text-emerald-400 mb-2 opacity-80" />
                        <div className="text-2xl font-bold text-white">{datasetAnalysis.ingest_result?.rows_imported} <span className="text-sm font-normal text-slate-400">rows</span></div>
                        <div className="text-xs uppercase tracking-widest text-slate-500 mt-1">Ingested to DB</div>
                     </div>
                     <div className="glass p-5 flex flex-col justify-center items-center text-center">
                        <Settings className="w-8 h-8 text-fuchsia-400 mb-2 opacity-80" />
                        <div className="text-2xl font-bold text-white">{datasetAnalysis.train_result?.r2_holdout ? Number(datasetAnalysis.train_result.r2_holdout).toFixed(3) : "—"}</div>
                        <div className="text-xs uppercase tracking-widest text-slate-500 mt-1">Model Score (R²)</div>
                     </div>
                  </div>
                )}

                {datasetAnalysis.train_result?.message && (
                  <div className="glass p-4 text-sm text-slate-300">
                    <span className="text-fuchsia-400 font-semibold mr-2">ML Pipeline:</span> 
                    {datasetAnalysis.train_result.message}
                  </div>
                )}

                {datasetAnalysis.model_recommendations && (
                  <div className="mt-8 pt-6 border-t border-white/10">
                    <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                      <BrainCircuit className="w-6 h-6 text-pitch-accent" /> Custom CSV Roster Rankings
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6 mt-4">
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.best_choice} highlight />
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.safe_choice} />
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.risky_choice} />
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.value_choice} />
                    </div>

                    <h4 className="text-lg font-semibold text-white mb-4 mt-8">Captaincy & Backups</h4>
                    <div className="grid md:grid-cols-2 gap-6">
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.captain_choice} highlight />
                      <PlayerPickCard data={datasetAnalysis.model_recommendations.vice_captain_choice} />
                    </div>
                    {datasetAnalysis.model_recommendations.backup_players && datasetAnalysis.model_recommendations.backup_players.length > 0 && (
                      <div className="grid md:grid-cols-3 gap-6 mt-6">
                        {datasetAnalysis.model_recommendations.backup_players.map((b) => (
                          <PlayerPickCard key={b.player_id} data={b} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
