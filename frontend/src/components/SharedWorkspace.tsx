import { useCallback, useRef, useState } from "react";
import {
  Loader2, Monitor, Search, Unplug, Users,
} from "lucide-react";
import { api, ApiError, type SharedProfile } from "../lib/api";
import { useProfileList } from "../hooks/useProfiles";
import { ProfileViewer } from "./ProfileViewer";
import { ProfileHome, Workspace } from "./Workspace";
import { StatusIndicator } from "./StatusIndicator";

interface Session {
  id: string;
  state: "opening" | "viewing" | "disconnected";
  message?: string;
}

export function SharedWorkspace({ onLogout }: { onLogout: () => void }) {
  const { profiles, loading, error, refresh } = useProfileList(api.listSharedProfiles);
  const [search, setSearch] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const selection = useRef(0);
  const selected = profiles.find((profile) => profile.id === session?.id);
  const filtered = profiles.filter((profile) => profile.name.toLowerCase().includes(search.trim().toLowerCase()));

  const leave = () => {
    selection.current++;
    setSession(null);
  };

  const disconnected = useCallback(() => {
    setSession((current) => current && {
      id: current.id, state: "disconnected", message: "连接已断开",
    });
  }, []);

  const open = async (profile: SharedProfile) => {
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

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="relative mx-4 mb-6 mt-1">
        <Search size={15} className="absolute top-1/2 -translate-y-1/2 left-3 text-slate-500" />
        <input type="search" placeholder="搜索浏览器" aria-label="搜索浏览器" className="input pl-9"
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className="px-5 flex items-center justify-between text-xs text-slate-600">
        <h2>共享浏览器</h2><span>{filtered.length}</span>
      </div>
      <nav aria-label="共享浏览器" className="mt-2 flex-1 overflow-y-auto px-3">
        {filtered.map((profile) => (
          <button key={profile.id} data-open-profile onClick={() => void open(profile)}
            aria-pressed={profile.id === selected?.id}
            className="flex w-full gap-3 items-center px-3 py-3 rounded-lg mb-1 text-left hover:bg-surface-3 aria-pressed:bg-blue-50 aria-pressed:text-blue-700">
            <StatusIndicator status={profile.status} />
            <span className="flex-1 truncate text-sm font-medium">{profile.name}</span>
            {profile.status === "running" ? (
              <span className="flex gap-1.5 items-center text-xs text-slate-600" title="在线连接">
                <Users size={14} /> {profile.viewer_count}
              </span>
            ) : <span className="text-xs text-slate-500">未启动</span>}
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="p-4 text-center text-sm text-slate-600">
            {loading ? "正在加载…" : error ? "列表加载失败，正在重试" : search ? "没有匹配项" : "暂无共享浏览器"}
          </p>
        )}
      </nav>
    </div>
  );

  return (
    <div className="h-dvh flex flex-col">
      <Workspace
        title={selected?.name ?? "团队工作台"}
        sidebar={sidebar}
        selectedId={selected?.id}
        onLogout={onLogout}
        toolbar={selected && (
          <>
            <span className="text-xs text-slate-500 hidden sm:inline">{selected.viewer_count} 个连接</span>
            <button className="btn-secondary flex items-center gap-1.5" onClick={leave}>
              <Unplug size={15} /> 离开
            </button>
          </>
        )}
      >
        {error && <p role="alert" className="bg-red-500/10 px-4 py-2 text-red-700 text-sm">浏览器列表更新失败，正在重试</p>}
        {loading ? (
          <div className="grid h-full place-items-center"><Loader2 className="animate-spin text-accent" /></div>
        ) : !selected || !session ? (
          <ProfileHome profiles={profiles} onOpen={open} />
        ) : session.state === "viewing" ? (
          <div className="min-h-0 h-full">
            <ProfileViewer key={selected.id} profileId={selected.id} profileName={selected.name}
              onDisconnect={disconnected} />
          </div>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center">
            <div>
              {session.state === "opening" ? (
                <Loader2 className="mx-auto mb-4 size-7 animate-spin text-indigo-400" />
              ) : <Monitor className="mx-auto mb-4 size-9 text-slate-500" strokeWidth={1.5} />}
              <p role="status" className="text-sm text-slate-700">
                {session.message ?? "正在打开浏览器…"}
              </p>
              {session.state === "disconnected" && (
                <button onClick={() => void open(selected)} className="btn-primary mt-4">重新进入</button>
              )}
            </div>
          </div>
        )}
      </Workspace>
    </div>
  );
}
