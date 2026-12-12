import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  BarChart3,
  Files,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { clearSession } from "../lib/api";
import { LanguageToggle, useI18n } from "../lib/i18n";
import { useSession } from "../lib/session";

const navigation = [
  { to: "/app", key: "nav.overview", index: "01", icon: LayoutDashboard, end: true },
  { to: "/app/contracts", key: "nav.contracts", index: "02", icon: Files },
  { to: "/app/rules", key: "nav.rules", index: "03", icon: ShieldCheck },
  { to: "/app/playbook", key: "nav.playbook", index: "04", icon: SlidersHorizontal },
  { to: "/app/precedents", key: "nav.precedents", index: "05", icon: Library },
  { to: "/app/evaluation", key: "nav.evaluation", index: "06", icon: BarChart3 },
];

function pageLabel(pathname: string, t: (key: string) => string): string {
  if (pathname === "/app") return t("shell.overview");
  if (/^\/app\/contracts\/\d+/.test(pathname)) return t("shell.contractReview");
  if (pathname.startsWith("/app/contracts")) return t("shell.contracts");
  if (pathname.startsWith("/app/rules")) return t("shell.rules");
  if (pathname.startsWith("/app/playbook")) return t("shell.playbook");
  if (pathname.startsWith("/app/precedents")) return t("shell.precedents");
  if (pathname.startsWith("/app/evaluation")) return t("shell.evaluation");
  return t("shell.overview");
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  return (
    <nav className="mt-8 flex-1">
      <div className="mb-3 flex items-center justify-between px-3">
        <span className="rule-label">{t("nav.workbench")}</span>
        <span className="font-mono text-[8px] text-slate/60">06</span>
      </div>
      <div className="border-t border-line">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                "group flex items-center gap-3 border-b border-line/70 px-3 py-3.5 text-[12.5px] transition",
                isActive
                  ? "border-l-2 border-l-seal bg-paper-3/80 text-ink"
                  : "border-l-2 border-l-transparent text-slate hover:bg-paper-3/40 hover:text-ink",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx(
                    "w-5 font-mono text-[9px] tracking-wider",
                    isActive ? "text-seal" : "text-slate/50",
                  )}
                >
                  {item.index}
                </span>
                <item.icon size={14} className={isActive ? "text-ink" : "text-slate/50"} />
                <span className="flex-1">{t(item.key)}</span>
                {isActive && <span className="h-1 w-1 bg-seal" />}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function AppShell() {
  const user = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const logout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[228px] flex-col border-r border-line bg-paper-2 px-4 py-5 lg:flex">
        <Link to="/app" className="px-2">
          <Logo />
        </Link>

        <div className="mt-7 border-y border-line px-2 py-3">
          <div className="rule-label">Workspace</div>
          <div className="mt-1.5 text-[11px] font-medium">{t("workspace.name")}</div>
          <div className="mt-1 font-mono text-[8px] tracking-wider text-slate">
            {t("workspace.demo")}
          </div>
        </div>

        <NavContent />

        <div className="border-t border-line px-2 pt-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 bg-moss" />
            <span className="font-mono text-[8px] uppercase tracking-wider text-slate">
              Demo environment
            </span>
          </div>
          <p className="mt-1.5 text-[9.5px] leading-4 text-slate/80">
            {t("workspace.offline")}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2.5 border-t border-line px-2 pt-4">
          <div className="flex h-7 w-7 items-center justify-center border border-ink/25 font-display text-[11px] font-semibold">
            {user.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-medium">{user.name}</div>
            <div className="truncate font-mono text-[8px] uppercase tracking-wider text-slate">
              {user.role}
            </div>
          </div>
          <button
            onClick={logout}
            className="p-1 text-slate/50 transition hover:text-seal"
            title={t("workspace.logout")}
          >
            <LogOut size={13} />
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-line bg-paper-2 px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate hover:text-ink"
              >
                <X size={17} />
              </button>
            </div>
            <NavContent onNavigate={() => setMobileOpen(false)} />
            <div className="border-t border-line px-2 pt-3 font-mono text-[8px] uppercase tracking-wider text-slate">
              Demo / Mock reasoning
            </div>
          </aside>
        </div>
      )}

      <div className="lg:pl-[228px]">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[1520px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 text-slate hover:text-ink lg:hidden"
            >
              <Menu size={17} />
            </button>

            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-slate">
              <span className="hidden sm:inline">ContractGuard</span>
              <span className="hidden text-slate/40 sm:inline">/</span>
              <span className="text-ink">{pageLabel(location.pathname, t)}</span>
            </div>

            <div className="ml-auto flex items-center gap-4">
              <LanguageToggle compact />
              <span className="hidden items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-wider text-slate sm:inline-flex">
                <span className="h-1.5 w-1.5 bg-moss" />
                {t("shell.rulesOnline")}
              </span>
              <span className="hidden h-4 w-px bg-line sm:block" />
              <div className="flex h-7 w-7 items-center justify-center border border-ink/25 font-display text-[11px] font-semibold">
                {user.name.slice(0, 1)}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
