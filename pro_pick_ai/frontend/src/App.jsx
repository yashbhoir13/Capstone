import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import MatchSelect from "./pages/MatchSelect";
import Dashboard from "./pages/Dashboard";
import Compare from "./pages/Compare";
import Analytics from "./pages/Analytics";
import Coach from "./pages/Coach";
import DataHub from "./pages/DataHub";

export default function App() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/matches" element={<MatchSelect />} />
          <Route path="/dashboard/:matchId" element={<Dashboard />} />
          <Route path="/dashboard" element={<Navigate to="/matches" replace />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/data-hub" element={<DataHub />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}
