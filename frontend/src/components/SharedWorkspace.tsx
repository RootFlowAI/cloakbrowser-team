import { useCallback, useRef, useState } from "react";
import {
  Loader2, LogOut, Monitor, PanelLeft, PanelsTopLeft, Search, Unplug, Users,
} from "lucide-react";
import { api, ApiError, type SharedProfile } from "../lib/api";
import { useProfileList } from "../hooks/useProfiles";
import { ProfileViewer } from "./ProfileViewer";
import { StatusIndicator } from "./StatusIndicator";

interface Session {
  id: string;
  state: "opening" | "viewing" | "disconnected";
  message?: string;
}

export function SharedWorkspace({ onLogout }: { onLogout: () => void }) {
  const { profiles, loading, error, refresh } = useProfileList(api.listSharedProfiles);
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const selection = useRef(0);
  const selected = profiles.find((profile) => profile.id === session?.id);
  const filtered = profiles.filter((profile) => profile.name.toLowerCase().includes(search.trim().toLowerCase()));

  const leave = () => {
    selection.current++;
    setSession(null);
    setSidebarOpen(true);
  };

  const disconnected = useCallback(() => {
    setSession((current) => current && {
      id: current.id, state: "disconnected", message: "连接已断开",
    });
  }, []);

  const open = async (profile: SharedProfile) => {
    if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
    if (session?.id === profile.id && session.state !== "disconnected") return;
    // A slow launch must not replace a more recent selection or reconnect after leaving.
    const request = ++selection.current;
    setSession({ id: profile.id, state: "opening" });
    try {
      await api.openSharedProfile(profile.id);
      if (selection.current !== request) return;
      setSession({ id: profile.id, state: "viewing" });
      void refresh();
    } catch (err) {
      if (selection.current !== request) return;
      const message = err instanceof ApiError && [400, 402, 409].includes(err.status)
        ? err.message : "打开失败，请重试或联系管理员";
      setSession({ id: profile.id, state: "disconnected", message });
    }
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-surface-0">
      {sidebarOpen && (
        <aside className="flex flex-col w-72 max-md:absolute max-md:inset-y-0 max-md:w-full z-10 shrink-0 border-r border-border bg-surface-1">
          <div className="flex items-center gap-2 px-5 min-h-16 font-semibold tracking-tight">
            <PanelsTopLeft size={21} className="text-indigo-400" /> CloakBrowser Team
            {selected && (
              <button className="ml-auto text-sm text-gray-400 md:hidden" onClick={() => setSidebarOpen(false)}>返回</button>
            )}
          </div>
          <div className="relative mx-4 mb-6 mt-1">
            <Search size={15} className="absolute top-2.5 left-3 text-gray-500" />
            <input type="search" placeholder="搜索浏览器" aria-label="搜索浏览器" className="input pl-9"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="px-5 flex items-center justify-between text-xs text-gray-400">
            <h2>共享浏览器</h2><span>{filtered.length}</span>
          </div>
          <nav aria-label="共享浏览器" className="mt-2 flex-1 overflow-y-auto px-3">
            {filtered.map((profile) => (
              <button key={profile.id} onClick={() => void open(profile)}
                aria-pressed={profile.id === selected?.id}
                className="flex w-full gap-3 items-center px-3 py-3 rounded-lg mb-1 text-left hover:bg-surface-2 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200">
                <StatusIndicator status={profile.status} />
                <span className="flex-1 truncate text-sm font-medium">{profile.name}</span>
                {profile.status === "running" ? (
                  <span className="flex gap-1.5 items-center text-xs text-gray-400" title="在线连接">
                    <Users size={14} /> {profile.viewer_count}
                  </span>
                ) : <span className="text-xs text-gray-500">未启动</span>}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="p-4 text-center text-sm text-gray-400">
                {loading ? "正在加载…" : error ? "列表加载失败，正在重试" : search ? "没有匹配项" : "暂无共享浏览器"}
              </p>
            )}
          </nav>
          <div className="flex items-center justify-between px-5 h-16 text-sm text-gray-400 border-t border-border">
            普通用户
            <button className="flex items-center gap-2 hover:text-white" onClick={onLogout}>
              <LogOut size={15} /> 退出登录
            </button>
          </div>
        </aside>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center gap-3 px-4 border-b border-border bg-surface-1">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} title="切换浏览器列表" className="p-1 text-gray-400 hover:text-white">
            <PanelLeft size={18} />
          </button>
          <h1 className="text-sm truncate font-medium">{selected?.name ?? "共享浏览器"}</h1>
          {selected && (
            <>
              <span className="text-xs shrink-0 text-gray-400">{selected.viewer_count} 个连接</span>
              <button className="btn-secondary ml-auto flex items-center gap-1.5 shrink-0" onClick={leave}>
                <Unplug size={15} /> 离开
              </button>
            </>
          )}
        </header>
        {error && <p role="alert" className="bg-red-500/10 px-4 py-2 text-red-300 text-sm">浏览器列表更新失败，正在重试</p>}
        {selected && session?.state === "viewing" ? (
          <div className="min-h-0 flex-1">
            <ProfileViewer key={selected.id} profileId={selected.id} profileName={selected.name}
              onDisconnect={disconnected} />
          </div>
        ) : (
          <div className="grid flex-1 place-items-center p-6 text-center">
            <div>
              {selected && session?.state === "opening" ? (
                <Loader2 className="mx-auto mb-4 size-7 animate-spin text-indigo-400" />
              ) : <Monitor className="mx-auto mb-4 size-9 text-gray-500" strokeWidth={1.5} />}
              <p role="status" className="text-sm text-gray-300">
                {selected && session ? session.message ?? "正在打开浏览器…" : "选择浏览器，加入共享会话"}
              </p>
              {selected && session?.state === "disconnected" && (
                <button onClick={() => void open(selected)} className="btn-primary mt-4">重新进入</button>
              )}
              {!sidebarOpen && !selected && (
                <button className="btn-secondary mt-4" onClick={() => setSidebarOpen(true)}>查看浏览器列表</button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
