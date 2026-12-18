import { AlertTriangle } from "lucide-react";
import type { SystemStatus } from "../lib/api";

const TIER_LABEL: Record<string, string> = {
  pro: "Pro",
  free: "免费版",
  none: "未配置许可",
};

const TIER_COLOR: Record<string, string> = {
  pro: "text-emerald-700",
  free: "text-sky-700",
  none: "text-amber-700",
};

/** Small always-visible badge showing which binary/tier the Manager is running. */
export function SystemStatusBadge({ status }: { status: SystemStatus | null }) {
  if (!status) return null;

  const tier = status.license_tier || "none";
  const title =
    tier === "none"
      ? "请在设置中添加许可证后再启动浏览器。"
      : `${TIER_LABEL[tier] ?? tier} 版本 ${status.binary_version}`;

  return (
    <span
      className="flex items-center gap-1.5 text-xs text-slate-500"
      title={title}
    >
      <span className={TIER_COLOR[tier] ?? "text-slate-600"}>
        {TIER_LABEL[tier] ?? tier}
      </span>
      {status.binary_version && (
        <>
          <span className="text-slate-400">·</span>
          <span className="font-mono">{status.binary_version}</span>
        </>
      )}
      {status.windows_fonts_complete === false && (
        <span className="flex items-center gap-1 text-amber-700" title={`Windows persona fonts incomplete: ${status.windows_fonts_present ?? 0}/${status.windows_fonts_required ?? 0} found`}>
          <AlertTriangle className="h-3.5 w-3.5" /> 字体不完整
        </span>
      )}
    </span>
  );
}
