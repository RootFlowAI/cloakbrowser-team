import { useState } from "react";
import { Code2 } from "lucide-react";
import { copyText } from "../lib/clipboard";

interface CdpEndpointButtonProps {
  cdpUrl: string | null;
}

export function CdpEndpointButton({ cdpUrl }: CdpEndpointButtonProps) {
  const [copied, setCopied] = useState(false);

  if (!cdpUrl) return null;

  const copyEndpoint = () => {
    const endpoint = `${window.location.protocol}//${window.location.host}${cdpUrl}`;
    copyText(endpoint).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch((error) => console.warn("[cdp] copy failed:", error));
  };

  return (
    <button
      onClick={copyEndpoint}
      className={`p-1 ${copied ? "text-emerald-700" : "text-slate-500 hover:text-slate-700"}`}
      title={copied ? "已复制" : "复制 CDP 地址"}
    >
      <Code2 className="h-3.5 w-3.5" />
    </button>
  );
}
