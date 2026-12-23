import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";

/** The link as a square to scan. Drawn here, so the link is never sent to a QR service. */
function Qr({ text }: { text: string }) {
  const { path, n } = useMemo(() => {
    const qr = qrcode(0, "L");
    qr.addData(text, "Byte");
    qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { path, n };
  }, [text]);
  return (
    <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label="QR code for the link" shapeRendering="crispEdges">
      <rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

export function ShareBox({ link, title, children, print, reveal }: { link: string; title: string; children?: React.ReactNode; print?: boolean; reveal?: boolean }) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied("yes"), () => setCopied("no"));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reveal) box.current?.scrollIntoView({ block: "center" });
  }, [reveal]);
  return (
    <div className="share-box" ref={box}>
      <Qr text={link} />
      <div className="stack">
        <h3>{title}</h3>
        {children}
        <div className="row">
          <button className="btn" onClick={() => void copy()}><Icon name={copied === "yes" ? "check" : "copy"} /> {copied === "yes" ? "Copied" : "Copy link"}</button>
          {"share" in navigator && <button className="btn quiet" onClick={() => void navigator.share({ title: "Tui", url: link }).catch(() => {})}><Icon name="share" /> Send</button>}
          {print && <button className="btn quiet" onClick={() => window.print()}><Icon name="print" /> Print</button>}
        </div>
        {copied === "no" && <label className="field">Copy this link<input readOnly value={link} onFocus={(e) => e.target.select()} /></label>}
      </div>
    </div>
  );
}
