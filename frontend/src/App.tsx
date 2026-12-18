import { useState, useCallback, useEffect, useRef } from "react";
import { Settings, Power, Unplug } from "lucide-react";
import { useProfiles } from "./hooks/useProfiles";
import { api, ApiError, setOnUnauthorized, type ProfileCreateData, type SystemStatus, type UpdateInfo, type LaunchDenial, type RuntimeConfig, type Role } from "./lib/api";
import { ProfileList } from "./components/ProfileList";
import { ProfileForm } from "./components/ProfileForm";
import { ProfileViewer } from "./components/ProfileViewer";
import { NativeWindowStatus } from "./components/NativeWindowStatus";
import { LaunchButton } from "./components/LaunchButton";
import { ProfileHome, Workspace } from "./components/Workspace";
import { SystemStatusBadge } from "./components/SystemStatusBadge";
import { UpdateBanner } from "./components/UpdateBanner";
import { LaunchErrorBanner } from "./components/LaunchErrorBanner";
import { SettingsPanel } from "./components/SettingsPanel";
import { SharedWorkspace } from "./components/SharedWorkspace";
import { LoginPage } from "./components/LoginPage";

type AuthState = "checking" | "required" | Role | "error";
type View = "empty" | "create" | "edit" | "view";

const DEFAULT_RUNTIME_CONFIG: RuntimeConfig = {
  sidebar_width: "16rem",
};

export default function App() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const checkAuth = useCallback(async () => {
    setAuthState("checking");
    try {
      const { role } = await api.authStatus();
      setAuthState(role ?? "required");
    } catch {
      setAuthState("error");
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => setAuthState("required"));
    void checkAuth();
    return () => setOnUnauthorized(null);
  }, [checkAuth]);

  const logout = async () => {
    try {
      await api.logout();
      setAuthState("required");
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) setAuthState("error");
    }
  };

  if (authState === "checking") {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-slate-500 text-sm">正在加载…</div>
      </div>
    );
  }

  if (authState === "error") {
    return (
      <div className="h-screen flex items-center justify-center bg-surface-0">
        <div className="text-center">
          <p className="text-red-600 text-sm mb-2">暂时无法连接服务器</p>
          <button
            onClick={checkAuth}
            className="text-xs text-slate-600 hover:text-slate-800 underline"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  if (authState === "required") {
    return <LoginPage onSuccess={setAuthState} />;
  }
  if (authState === "user") {
    return <SharedWorkspace onLogout={logout} />;
  }
  return <AppContent onLogout={logout} />;
}

function AppContent({ onLogout }: { onLogout: () => void }) {
  const { profiles, loading, error, create, update, remove, reorder, launch, stop, reset, duplicate } = useProfiles();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<View>("empty");
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [launchError, setLaunchError] = useState<LaunchDenial | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig>(DEFAULT_RUNTIME_CONFIG);

  const handleQuit = useCallback(async () => {
    if (!window.confirm("关闭服务后，所有浏览器都会停止，所有成员将断开连接。确认关闭？")) {
      return;
    }
    setStopped(true);
    try {
      await api.shutdown();
    } catch {
      // The server exits mid-request, so a network error here is expected.
    }
  }, []);

  useEffect(() => {
    api.getStatus().then(setSystemStatus).catch(() => setSystemStatus(null));
    api.checkUpdate().then(setUpdateInfo).catch(() => setUpdateInfo(null));
  }, []);

  useEffect(() => {
    let cancelled = false;

    api.getConfig()
      .then((config) => {
        if (!cancelled) {
          setRuntimeConfig({ ...DEFAULT_RUNTIME_CONFIG, ...config });
        }
      })
      .catch((err) => {
        console.warn("[config] failed to load runtime config:", err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selected = profiles.find((p) => p.id === selectedId) ?? null;

  // Switching profiles clears the banner (like X); a post-handshake denial
  // (profile.last_error, arriving via the poll) shows only while its own
  // profile stays selected, never carried across a switch.
  const prevSelectedId = useRef(selectedId);
  const selectedLastErrorMsg = selected?.last_error?.message ?? null;
  useEffect(() => {
    const switched = prevSelectedId.current !== selectedId;
    prevSelectedId.current = selectedId;
    if (switched) {
      setLaunchError(null);
      return;
    }
    if (selected?.last_error) setLaunchError(selected.last_error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selectedLastErrorMsg]);

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    const profile = profiles.find((p) => p.id === id);
    setView(profile?.status === "running" ? "view" : "edit");
  }, [profiles]);

  const handleNew = useCallback(() => {
    setSelectedId(null);
    setView("create");
  }, []);

  const handleCreate = useCallback(async (data: ProfileCreateData) => {
    const profile = await create(data);
    if (profile) {
      setSelectedId(profile.id);
      setView("edit");
    }
  }, [create]);

  const handleUpdate = useCallback(async (data: ProfileCreateData) => {
    if (!selectedId) return;
    await update(selectedId, data);
  }, [selectedId, update]);

  const handleDelete = useCallback(async () => {
    if (!selectedId) return;
    await remove(selectedId);
    setSelectedId(null);
    setView("empty");
  }, [selectedId, remove]);

  const handleLaunch = useCallback(async () => {
    if (!selectedId) return;
    setLaunchError(null);
    try {
      const result = await launch(selectedId);
      if (result) setView("view");
    } catch (err) {
      // A license denial (out of seats, bad/expired key) → 402/403 with a
      // structured detail; surface it in the top banner.
      if (err instanceof ApiError && (err.status === 402 || err.status === 403)) {
        setLaunchError({
          message: err.message,
          reason: (err.reason as LaunchDenial["reason"]) ?? "license",
          upgrade_url: err.upgradeUrl,
        });
      } else {
        setLaunchError({
          message: err instanceof Error ? err.message : "Failed to launch profile",
          reason: "license",
        });
      }
    }
  }, [selectedId, launch]);

  const handleStop = useCallback(async () => {
    if (!selectedId) return;
    await stop(selectedId);
    setView("edit");
  }, [selectedId, stop]);

  const handleReset = useCallback(async () => {
    if (!selectedId) return;
    await reset(selectedId);
    // Stays in the edit view — the profile is wiped but not launched.
  }, [selectedId, reset]);

  const handleDuplicate = useCallback(async (includeBrowserState: boolean) => {
    if (!selectedId) return;
    const profile = await duplicate(selectedId, includeBrowserState);
    if (profile) {
      setSelectedId(profile.id);
      setView("edit");
    }
  }, [selectedId, duplicate]);

  const handleClipboardSyncChange = useCallback(async (enabled: boolean) => {
    if (!selectedId) throw new Error("No profile selected");
    const updated = await update(selectedId, { clipboard_sync: enabled });
    if (!updated) throw new Error("Failed to save clipboard preference");
  }, [selectedId, update]);

  const handleVncDisconnect = useCallback(() => {
    setView("edit");
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-slate-500 text-sm">正在加载…</div>
      </div>
    );
  }

  if (stopped) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-surface-0 text-center px-6">
        <Power className="h-10 w-10 text-slate-400 mb-4" />
        <h1 className="text-lg font-medium mb-1">共享浏览器服务已关闭</h1>
        <p className="text-sm text-slate-500">现在可以关闭此标签页。</p>
        <p className="text-xs text-slate-400 mt-4">重新启动应用即可恢复服务。</p>
      </div>
    );
  }

  return (
    <div className="h-dvh flex flex-col">
      {settingsOpen && (
        <SettingsPanel
          onClose={() => setSettingsOpen(false)}
          onSaved={setSystemStatus}
          onQuit={handleQuit}
        />
      )}
      {updateInfo?.update_available && !updateDismissed && (
        <UpdateBanner info={updateInfo} onDismiss={() => setUpdateDismissed(true)} />
      )}
      {launchError && (
        <LaunchErrorBanner error={launchError} onDismiss={() => setLaunchError(null)} />
      )}
      <Workspace
        admin
        selectedId={selected?.id ?? view}
        title={selected?.name ?? (view === "create" ? "新建环境" : "浏览器管理")}
        sidebarWidth={runtimeConfig.sidebar_width}
        sidebar={
          <ProfileList
            profiles={profiles} selectedId={selectedId} onSelect={handleSelect}
            onNew={handleNew} onReorder={reorder}
          />
        }
        toolbar={
          <>
            {selected?.status === "running" && (
              <span className="text-xs text-slate-500 max-md:hidden">{selected.viewer_count} 个连接</span>
            )}
            {view === "view" && selected?.status === "running" && selected.viewer_mode === "vnc" && (
              <button className="icon-btn" title="离开会话，保持浏览器运行" onClick={() => {
                setSelectedId(null);
                setView("empty");
              }}><Unplug size={17} /></button>
            )}
            {selected && (
              <LaunchButton key={selected.id} status={selected.status} onLaunch={handleLaunch} onStop={handleStop} />
            )}
            <div className="max-lg:hidden"><SystemStatusBadge status={systemStatus} /></div>
            <button onClick={() => setSettingsOpen(true)} className="icon-btn" title="系统设置">
              <Settings size={18} />
            </button>
          </>
        }
        onLogout={onLogout}
      >
        {error && <div role="alert" className="px-4 py-2 bg-red-50 text-red-700 text-sm">{error}</div>}
        {view !== "create" && !selected && (
          <ProfileHome profiles={profiles} onOpen={(profile) => handleSelect(profile.id)} onCreate={handleNew}
            onConfigureLicense={systemStatus?.license_tier === "none" ? () => setSettingsOpen(true) : undefined} />
        )}

        {view === "create" && (
          <ProfileForm
            profile={null}
            hostOs={systemStatus?.host_os ?? null}
            viewerMode={systemStatus?.viewer_mode ?? null}
            onSave={handleCreate}
            onCancel={() => setView("empty")}
          />
        )}

        {selected && (view === "edit" || (view === "view" && selected.status === "stopped")) && (
          <ProfileForm
            profile={selected}
            hostOs={systemStatus?.host_os ?? null}
            viewerMode={systemStatus?.viewer_mode ?? null}
            onSave={handleUpdate}
            onDelete={handleDelete}
            onReset={handleReset}
            onDuplicate={handleDuplicate}
            onCancel={() => {
              setSelectedId(null);
              setView("empty");
            }}
          />
        )}

        {view === "view" && selected && selected.status === "running" && (
          selected.viewer_mode === "vnc" ? (
            <ProfileViewer
              key={selected.id}
              profileId={selected.id}
              profileName={selected.name}
              cdpUrl={selected.cdp_url}
              clipboardSync={selected.clipboard_sync}
              onClipboardSyncChange={handleClipboardSyncChange}
              onDisconnect={handleVncDisconnect}
            />
          ) : (
            <NativeWindowStatus
              key={selected.id}
              profileId={selected.id}
              profileName={selected.name}
              cdpUrl={selected.cdp_url}
              capturePreview={selected.capture_preview}
            />
          )
        )}
      </Workspace>
    </div>
  );
}
