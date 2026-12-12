import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import clsx from "clsx";
import {
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  ChevronRight,
} from "lucide-react";
import { Logo } from "./Logo";
import { clearSession } from "../lib/api";
import { useSession } from "../lib/session";

const navigation = [
  { to: "/app", label: "概览", icon: LayoutDashboard, end: true },
  { to: "/app/contracts", label: "合同审查", icon: Files },
  { to: "/app/rules", label: "风险规则库", icon: ShieldCheck },
  { to: "/app/playbook", label: "审查策略", icon: SlidersHorizontal },
];

function pageTitle(pathname: string): string {
  if (pathname === "/app") return "概览";
  if (/^\/app\/contracts\/\d+/.test(pathname)) return "合同审查详情";
  if (pathname.startsWith("/app/contracts")) return "合同审查";
  if (pathname.startsWith("/app/rules")) return "风险规则库";
  if (pathname.startsWith("/app/playbook")) return "审查策略";
  return "工作台";
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="mt-8 flex-1 space-y-1">
      <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/30">
        工作台
      </div>
      {navigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            clsx(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition",
              isActive
                ? "bg-paper/[0.09] text-paper shadow-[inset_0_0_0_1px_rgba(246,243,236,0.08)]"
                : "text-paper/55 hover:bg-paper/[0.05] hover:text-paper/90",
            )
          }
        >
          {({ isActive }) => (
            <>
              <item.icon
                size={17}
                className={clsx(
                  "transition",
                  isActive ? "text-gold" : "text-paper/40 group-hover:text-paper/70",
                )}
              />
              <span>{item.label}</span>
              {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const user = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const logout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] flex-col bg-ink px-4 py-6 lg:flex">
        <Link to="/app" className="px-2">
          <Logo dark />
        </Link>

        <div className="mt-6 flex items-center gap-2 rounded-xl border border-paper/10 bg-paper/[0.04] px-3 py-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-gold/15">
            <Sparkles size={12} className="text-gold" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-paper/80">
              星澜智能 · 法务空间
            </div>
            <div className="text-[9px] uppercase tracking-wider text-paper/35">
              Demo Workspace
            </div>
          </div>
        </div>

        <NavContent />

        <div className="rounded-xl border border-gold/20 bg-gold/[0.06] p-3">
          <div className="flex items-center gap-2 text-[11px] font-medium text-gold">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
            演示环境
          </div>
          <p className="mt-1.5 text-[10px] leading-4 text-paper/45">
            当前使用离线 Mock 推理与示例合同，可随时切换华为云 MaaS。
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2.5 border-t border-paper/10 pt-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-paper/10 text-[12px] font-semibold text-paper">
            {user.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-medium text-paper/85">{user.name}</div>
            <div className="truncate text-[10px] text-paper/40">{user.role}</div>
          </div>
          <button
            onClick={logout}
            className="rounded-lg p-1.5 text-paper/35 transition hover:bg-paper/10 hover:text-paper/80"
            title="退出演示"
          >
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[270px] flex-col bg-ink px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Logo dark />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-paper/60 hover:bg-paper/10"
              >
                <X size={18} />
              </button>
            </div>
            <NavContent onNavigate={() => setMobileOpen(false)} />
            <div className="text-[10px] text-paper/35">演示环境 · Mock 推理</div>
          </aside>
        </div>
      )}

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-30 border-b border-ink/[0.07] bg-paper/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink/70 hover:bg-ink/5 lg:hidden"
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-1.5 text-[12px] text-slate">
              <span className="hidden sm:inline">工作台</span>
              <ChevronRight size={12} className="hidden sm:inline text-slate/50" />
              <span className="font-medium text-ink">{pageTitle(location.pathname)}</span>
            </div>

            <div className="ml-auto flex items-center gap-3">
              <span className="hidden items-center gap-1.5 rounded-full border border-moss/20 bg-moss/[0.07] px-2.5 py-1 text-[10px] font-medium text-moss sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-moss" />
                22 条规则在线
              </span>
              <div className="hidden h-5 w-px bg-ink/10 sm:block" />
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-paper">
                {user.name.slice(0, 1)}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
