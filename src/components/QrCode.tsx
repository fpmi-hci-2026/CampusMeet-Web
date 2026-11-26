"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** Renders the signed ticket payload as an inline SVG QR code (no network, works offline). */
export function QrCode({ value, label, size = 176 }: { value: string; label: string; size?: number }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#0d0d0d", light: "#ffffff" } })
      .then((markup) => alive && setSvg(markup))
      .catch(() => alive && setSvg(null));
    return () => {
      alive = false;
    };
  }, [value]);
  return (
    <div
      role="img"
      aria-label={label}
      style={{ width: size, height: size, background: "#fff", borderRadius: 8, padding: 6 }}
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
