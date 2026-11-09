import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QR({ value, size = 200, label }: { value: string; size?: number; label: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1B211C", light: "#FBF9F3" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [value]);
  return (
    <div role="img" aria-label={label} style={{ width: size, height: size }} className="[&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
