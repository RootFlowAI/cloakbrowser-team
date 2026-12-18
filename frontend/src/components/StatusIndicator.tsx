interface StatusIndicatorProps {
  status: "running" | "stopped";
  size?: "sm" | "md";
}

export function StatusIndicator({ status, size = "sm" }: StatusIndicatorProps) {
  const running = status === "running";
  const color = running ? "bg-emerald-500 ring-emerald-100" : "bg-slate-300 ring-slate-100";
  return (
    <span title={running ? "运行中" : "未启动"}
      className={`inline-block rounded-full shrink-0 ring-[3px] ${size === "md" ? "size-2.5" : "size-2"} ${color}`} />
  );
}
