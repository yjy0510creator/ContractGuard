import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2, RefreshCw, ServerOff } from "lucide-react";
import { ensureDemoSession } from "./lib/api";
import { SessionContext } from "./lib/session";
import { useI18n } from "./lib/i18n";
import type { User } from "./lib/types";
import { AppShell } from "./components/AppShell";
import { Landing } from "./pages/Landing";
import { Dashboard } from "./pages/Dashboard";
import { Contracts } from "./pages/Contracts";
import { ContractDetailPage } from "./pages/ContractDetail";
import { RulesPage } from "./pages/Rules";
import { PlaybookPage } from "./pages/Playbook";
import { ReportPage } from "./pages/Report";
import { PrecedentsPage } from "./pages/Precedents";
import { EvaluationPage } from "./pages/Evaluation";

export default function App() {
  const { t } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const boot = () => {
    setReady(false);
    setError("");
    ensureDemoSession()
      .then((session) => setUser(session))
      .catch(() => setError(t("app.offline")))
      .finally(() => setReady(true));
  };

  useEffect(() => {
    boot();
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink">
          <Loader2 className="h-5 w-5 animate-spin text-gold" />
        </div>
        <div className="mt-4 font-display text-sm text-ink">{t("app.connecting")}</div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6">
        <div className="w-full max-w-md rounded-3xl border border-ink/10 bg-white/70 p-8 text-center shadow-card">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rust/10">
            <ServerOff className="h-5 w-5 text-rust" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold">{t("app.offlineTitle")}</h1>
          <p className="mt-2 text-[12px] leading-6 text-slate">{error}</p>
          <code className="mt-4 block rounded-xl bg-ink px-3 py-2 text-left text-[11px] text-paper/70">
            cd backend
            <br />
            .venv\Scripts\python -m uvicorn app.main:app --port 8000
          </code>
          <button onClick={boot} className="btn-primary mt-5 w-full">
            <RefreshCw size={14} />
            {t("app.reconnect")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <SessionContext.Provider value={user}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="contracts" element={<Contracts />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="contracts/:id/report" element={<ReportPage />} />
          <Route path="rules" element={<RulesPage />} />
          <Route path="playbook" element={<PlaybookPage />} />
          <Route path="precedents" element={<PrecedentsPage />} />
          <Route path="evaluation" element={<EvaluationPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SessionContext.Provider>
  );
}
