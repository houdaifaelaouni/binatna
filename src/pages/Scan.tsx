import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import jsQR from "jsqr";
import { Notice, Page } from "../components/Layout";

export function codeFromScan(text: string): string | null {
  const m = text.match(/\/verify\/([A-Za-z0-9]+)/) || text.trim().match(/^([A-Za-z0-9]{10})$/);
  return m ? m[1].toUpperCase() : null;
}

export default function Scan() {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "running" | "denied" | "unsupported">("idle");
  const [typed, setTyped] = useState("");
  const [hint, setHint] = useState("");
  const navigate = useNavigate();
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return setStatus("unsupported");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch {
      return setStatus("denied");
    }
    const v = video.current!;
    v.srcObject = stream.current;
    await v.play();
    setStatus("running");
    const Detector = (window as any).BarcodeDetector;
    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;
    const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;

    const tick = async () => {
      if (!stream.current) return;
      let text: string | null = null;
      try {
        if (detector) {
          const found = await detector.detect(v);
          text = found[0]?.rawValue ?? null;
        } else if (v.videoWidth) {
          canvas.current!.width = v.videoWidth;
          canvas.current!.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const img = ctx.getImageData(0, 0, v.videoWidth, v.videoHeight);
          text = jsQR(img.data, img.width, img.height)?.data ?? null;
        }
      } catch { /* keep scanning */ }
      const code = text ? codeFromScan(text) : null;
      if (code) {
        stream.current.getTracks().forEach((t) => t.stop());
        stream.current = null;
        navigator.vibrate?.(80);
        return navigate(`/verify/${code}`);
      }
      if (text) setHint("That QR code is not a Tripcelona pass.");
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return (
    <Page narrow>
      <p className="kicker">Driver</p>
      <h1 className="mt-2 text-5xl font-bold uppercase">Scan a pass</h1>
      <div className="mt-6 overflow-hidden rounded-xl bg-ink">
        <video ref={video} className={`aspect-square w-full object-cover ${status === "running" ? "" : "hidden"}`} playsInline muted />
        {status !== "running" && (
          <div className="flex aspect-square flex-col items-center justify-center gap-4 p-6 text-center text-paper">
            <p className="text-paper/80">Point the camera at the QR code on the passenger's phone.</p>
            <button type="button" className="btn btn-primary" onClick={start}>Start camera</button>
          </div>
        )}
      </div>
      <canvas ref={canvas} className="hidden" />
      <div className="mt-4 space-y-2">
        {status === "denied" && <Notice tone="warn">Camera access was refused. Allow it in the browser settings, or type the code below.</Notice>}
        {status === "unsupported" && <Notice tone="warn">This browser cannot open the camera. Type the code below.</Notice>}
        {hint && <Notice tone="warn">{hint}</Notice>}
      </div>
      <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = codeFromScan(typed.replace(/[\s-]/g, "")); if (c) navigate(`/verify/${c}`); else setHint("A pass code has 10 letters and numbers."); }}>
        <label htmlFor="typed" className="sr-only">Pass code</label>
        <input id="typed" className="field font-mono uppercase tracking-widest" placeholder="Type the code" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="btn btn-pine">Check</button>
      </form>
    </Page>
  );
}
