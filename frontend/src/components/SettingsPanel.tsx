import { useEffect, useState } from "react";
import { Loader2, Power, X } from "lucide-react";
import { api, type ManagerSettings, type SystemStatus } from "../lib/api";

interface SettingsPanelProps {
  onClose: () => void;
  onQuit: () => void;
  onSaved: (status: SystemStatus) => void;
}

/**
 * In-app settings — replaces hand-editing a .env for the native app.
 * v1 exposes the license key + release channel; the field list is kept flat so
 * future settings drop in as new rows.
 */
export function SettingsPanel({ onClose, onSaved, onQuit }: SettingsPanelProps) {
  const [current, setCurrent] = useState<ManagerSettings | null>(null);
  const [licenseKey, setLicenseKey] = useState("");
  const [channel, setChannel] = useState<"stable" | "preview">("stable");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setCurrent(s);
        setChannel(s.release_channel === "preview" ? "preview" : "stable");
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "加载设置失败"),
      );
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose, saving]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      // Send license_key only when the user typed something (empty input =
      // leave the existing key untouched, not clear it).
      const payload: { license_key?: string; release_channel: string } = {
        release_channel: channel,
      };
      if (licenseKey.trim()) payload.license_key = licenseKey.trim();
      const status = await api.updateSettings(payload);
      onSaved(status);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存设置失败");
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    setSaving(true);
    setError(null);
    try {
      const status = await api.updateSettings({ license_key: "" });
      onSaved(status);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "移除密钥失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 backdrop-blur-[3px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog" aria-label="系统设置" aria-modal="true"
        className="w-full max-h-[92dvh] overflow-y-auto max-w-md rounded-2xl border border-border bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <h2 className="text-base font-semibold">系统设置</h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            title="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <label className="label">CloakBrowser 许可证</label>
            <input
              className="input font-mono"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              placeholder={
                current?.license_key_set
                  ? `当前 ${current.license_key_masked ?? "已设置"}，输入新密钥替换`
                  : "请输入以 cb_ 开头的密钥"
              }
            />
            <p className="mt-1 text-xs text-slate-500">
              所有环境共享许可的并发额度。{" "}
              <a
                href="https://cloakbrowser.dev/free"
                target="_blank"
                rel="noreferrer"
                className="text-accent hover:underline"
              >
                获取免费密钥
              </a>
            </p>
          </div>

          <div>
            <label className="label">更新通道</label>
            <select
              className="input"
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value === "preview" ? "preview" : "stable")
              }
            >
              <option value="stable">稳定版</option>
              <option value="preview">预览版</option>
            </select>
          </div>

          <button type="button" onClick={onQuit} disabled={saving}
            className="flex items-center gap-2 text-xs text-slate-500 hover:text-red-600">
            <Power size={14} /> 关闭共享浏览器服务
          </button>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-5">
          {current?.license_key_set ? (
            <button
              onClick={handleClearKey}
              disabled={saving}
              className="text-xs text-slate-500 hover:text-red-600 disabled:opacity-50"
            >
              移除密钥
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button onClick={onClose} disabled={saving} className="btn-secondary">
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex items-center gap-1.5"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "应用中…" : "保存"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
