import { Globe, MousePointer2 } from "lucide-react";

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true"><Globe /></span>
      <span>CloakBrowser <span className="brand-team">Team</span></span>
    </div>
  );
}

export function BrowserArt() {
  return (
    <div className="browser-art" aria-hidden="true">
      <div className="glass-window glass-back" />
      <div className="glass-window glass-front">
        <div className="glass-chrome"><i /><i /><i /><span /></div>
        <div className="glass-globe"><Globe strokeWidth={0.85} /></div>
      </div>
      <MousePointer2 className="art-cursor art-cursor-orange" strokeWidth={1.4} />
      <MousePointer2 className="art-cursor art-cursor-blue" strokeWidth={1.4} />
    </div>
  );
}
