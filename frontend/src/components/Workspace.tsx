import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, ChevronRight, Globe, KeyRound, LogOut, PanelLeft, PanelLeftClose,
  Plus, ShieldCheck, UserRound, Users, X,
} from "lucide-react";
import { Brand, BrowserArt } from "./Brand";
import { StatusIndicator } from "./StatusIndicator";
import type { SharedProfile } from "../lib/api";

interface WorkspaceProps {
  sidebar: ReactNode;
  sidebarWidth?: string;
  selectedId?: string;
  title: string;
  toolbar?: ReactNode;
  admin?: boolean;
  onLogout: () => void;
  children: ReactNode;
}

export function Workspace({ sidebar, sidebarWidth = "18rem", selectedId, title, toolbar, admin, onLogout, children }: WorkspaceProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    if (!drawer) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [drawer]);

  const toggleSidebar = () => {
    if (window.matchMedia("(max-width: 767px)").matches) setDrawer(!drawer);
    else setCollapsed(!collapsed);
  };

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-surface-0">
      {drawer && (
        <button className="fixed inset-0 bg-slate-950/30 z-20 md:hidden" onClick={() => setDrawer(false)} aria-label="收起侧栏" />
      )}
      <aside aria-label="Profile sidebar" style={{ width: sidebarWidth }}
        className={`work-side max-md:fixed max-md:inset-y-0 max-md:z-30 max-md:w-[min(88vw,320px)]! ${drawer ? "" : "max-md:hidden"} ${collapsed ? "md:hidden" : ""}`}>
        <div className="flex items-center justify-between shrink-0 overflow-hidden">
          <Brand />
          <button className="icon-btn mr-3 md:hidden" onClick={() => setDrawer(false)} title="关闭侧栏"><X size={18} /></button>
        </div>
        <div className="flex-1 min-h-0" onClick={(event) => {
          if ((event.target as Element).closest("[data-open-profile]")) setDrawer(false);
        }}>{sidebar}</div>
      </aside>
      <main className="flex flex-1 min-w-0 flex-col">
        <header className="work-header">
          <button className="icon-btn -ml-1" onClick={toggleSidebar} title="切换侧栏">
            {collapsed ? <PanelLeft size={19} /> : <PanelLeftClose size={19} className="max-md:hidden" />}
            {!collapsed && <PanelLeft size={19} className="md:hidden" />}
          </button>
          <h1 className="min-w-0 truncate text-[15px] font-semibold" title={title}>{title}</h1>
          <div className="ml-auto flex items-center gap-2 shrink-0 max-sm:gap-1">
            {toolbar}
            <div className="mx-1 h-5 border-l border-border max-sm:hidden" />
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700 max-sm:hidden">
              <span className="rounded-full grid size-8 place-items-center bg-blue-50 text-accent">
                {admin ? <ShieldCheck size={17} /> : <UserRound size={16} />}
              </span>
              {admin ? "管理员" : "普通用户"}
            </span>
            <button onClick={onLogout} className="icon-btn" title="退出登录"><LogOut size={17} /></button>
          </div>
        </header>
        <div key={selectedId} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </main>
    </div>
  );
}

interface ProfileHomeProps {
  profiles: SharedProfile[];
  onOpen: (profile: SharedProfile) => void;
  onCreate?: () => void;
  onConfigureLicense?: () => void;
}

export function ProfileHome({ profiles, onOpen, onCreate, onConfigureLicense }: ProfileHomeProps) {
  const runningCount = profiles.filter((profile) => profile.status === "running").length;
  const empty = profiles.length === 0;
  return (
    <div className="mx-auto flex min-h-full max-w-[1140px] flex-col px-8 py-8 max-sm:px-5 max-sm:py-5 lg:px-12 lg:py-10">
      {onConfigureLicense && (
        <button onClick={onConfigureLicense} className="flex w-full items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3.5 text-left text-sm text-blue-950 hover:bg-blue-100/70">
          <KeyRound size={17} className="shrink-0 text-accent" />
          <span>启动浏览器前，请先配置 CloakBrowser 许可证。</span>
          <span className="ml-auto flex items-center shrink-0 gap-1 font-medium text-accent">去设置 <ChevronRight size={15} /></span>
        </button>
      )}
      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center pt-8 pb-16">
          <div className="home-art"><BrowserArt /></div>
          <h2 className="text-[22px] font-semibold mt-7">{onCreate ? "创建第一个浏览器环境" : "暂无共享浏览器"}</h2>
          <p className="text-slate-500 text-sm mt-3 leading-6">
            {onCreate ? "创建后，团队成员就能进入同一个浏览器共同操作。" : "请联系管理员创建浏览器环境，列表会自动更新。"}
          </p>
          {onCreate && <button onClick={onCreate} className="btn-primary mt-6 inline-flex gap-2 items-center px-5 py-3"><Plus size={17} />新建环境</button>}
        </div>
      ) : (
        <section className={onConfigureLicense ? "mt-8" : ""}>
          <div className="flex flex-wrap gap-x-4 gap-y-2 mb-6 items-baseline">
            <h2 className="text-[24px] font-semibold tracking-tight">全部环境</h2>
            <span className="text-[13px] text-slate-500">共 {profiles.length} 个，{runningCount} 个运行中</span>
          </div>
          <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,245px),1fr))]">
            {profiles.map((profile) => (
              <button key={profile.id} onClick={() => onOpen(profile)} className="group flex min-w-0 flex-col text-left p-5 rounded-2xl border border-border bg-white shadow-[0_2px_5px_#18356504] hover:shadow-[0_8px_26px_#153a8a0c] hover:border-blue-200 transition-all">
                <span className="flex w-full justify-between items-center mb-6">
                  <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-accent"><Globe size={21} /></span>
                  <span className="flex gap-2 items-center text-xs text-slate-500">
                    <StatusIndicator status={profile.status} />{profile.status === "running" ? "运行中" : "未启动"}
                  </span>
                </span>
                <span className="truncate max-w-full text-base font-semibold" title={profile.name}>{profile.name}</span>
                <span className="mt-3 flex items-center justify-between gap-2 w-full text-[13px]">
                  <span className="text-slate-500 flex gap-1.5 items-center"><Users size={15} /> {profile.viewer_count} 个连接</span>
                  <span className="text-accent font-medium flex gap-1 items-center">
                    {profile.status === "running" ? "进入" : onCreate ? "管理" : "打开"}
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
