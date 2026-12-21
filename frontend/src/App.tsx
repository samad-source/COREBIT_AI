import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Activity, Camera, CircleStop, CloudUpload, HardHat,
  Radio, ShieldCheck, Thermometer, Video, LogIn, LogOut, UserRound,
} from "lucide-react";

const API = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";
const INSPECTION_ID = "local-demo-inspection";

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameCallbackRef = useRef<number | null>(null);
  const frameNumberRef = useRef(0);

  const [cameraOn, setCameraOn] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [received, setReceived] = useState(0);
  const [serverStatus, setServerStatus] = useState("Checking API…");
  const [user, setUser] = useState<{id:number;full_name:string;email:string;email_verified:boolean} | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login"|"register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/v1/auth/me`, { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false));
    fetch(`${API}/health`)
      .then((r) => r.json())
      .then((data) => setServerStatus(data.status === "ok" ? "API connected" : "API unavailable"))
      .catch(() => setServerStatus("API unavailable"));
    return () => {
      stopStream();
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setAuthBusy(true);
    try {
      const endpoint = authMode === "register" ? "register" : "login";
      const payload = authMode === "register"
        ? { full_name: authName, email: authEmail, password: authPassword }
        : { email: authEmail, password: authPassword };
      const response = await fetch(`${API}/api/v1/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Authentication failed");
      setUser(data);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign in");
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    await fetch(`${API}/api/v1/auth/logout`, { method: "POST", credentials: "include" });
    stopStream();
    stopCamera();
    setUser(null);
    setAuthMode("login");
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      setStatus("Camera ready");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not access camera");
    }
  }

  function stopCamera() {
    if (frameCallbackRef.current !== null && videoRef.current?.cancelVideoFrameCallback) {
      videoRef.current.cancelVideoFrameCallback(frameCallbackRef.current);
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }

  async function startStream() {
    if (!videoRef.current || !canvasRef.current) return;
    const wsUrl = API.replace(/^http/, "ws") + `/api/v1/live/${INSPECTION_ID}`;
    const socket = new WebSocket(wsUrl);
    socket.binaryType = "arraybuffer";
    socketRef.current = socket;

    socket.onopen = () => {
      setStreaming(true);
      setStatus("Live frame transport connected");
      sendNextFrame();
    };
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "frame_received") setReceived(message.frame_number);
      } catch {
        // Ignore non-JSON messages in this starter.
      }
    };
    socket.onerror = () => setStatus("Streaming connection error");
    socket.onclose = () => {
      setStreaming(false);
      setStatus("Stream disconnected");
    };
  }

  function sendNextFrame() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const socket = socketRef.current;
    if (!video || !canvas || !socket || socket.readyState !== WebSocket.OPEN) return;

    // requestVideoFrameCallback schedules work for each frame presented by
    // the video element. This starter sends each callback frame as JPEG.
    const context = canvas.getContext("2d");
    if (!context || video.videoWidth === 0 || video.videoHeight === 0) {
      scheduleNext();
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const currentFrame = ++frameNumberRef.current;

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setStatus(`Could not encode frame ${currentFrame}`);
        scheduleNext();
        return;
      }
      const activeSocket = socketRef.current;
      if (activeSocket?.readyState === WebSocket.OPEN) {
        try {
          // Awaiting send completion is not an inference acknowledgement.
          // Browser WebSocket has no per-message server-processing promise.
          activeSocket.send(blob);
        } catch {
          setStatus("Frame transport failed");
        }
      }
      scheduleNext();
    }, "image/jpeg", 0.82);
  }

  function scheduleNext() {
    const video = videoRef.current;
    if (!video) return;
    if ("requestVideoFrameCallback" in video) {
      frameCallbackRef.current = video.requestVideoFrameCallback(() => sendNextFrame());
    } else {
      // Fallback for browsers without requestVideoFrameCallback.
      requestAnimationFrame(() => sendNextFrame());
    }
  }

  function stopStream() {
    if (frameCallbackRef.current !== null && videoRef.current?.cancelVideoFrameCallback) {
      videoRef.current.cancelVideoFrameCallback(frameCallbackRef.current);
      frameCallbackRef.current = null;
    }
    socketRef.current?.close();
    socketRef.current = null;
    setStreaming(false);
  }

  if (authLoading) {
    return <main className="shell"><div className="auth-loading">Loading your COREBIT workspace…</div></main>;
  }

  if (!user) {
    return (
      <main className="auth-shell">
        <div className="auth-brand"><span className="brand-mark"><Activity size={20}/></span> COREBIT <b>AI</b></div>
        <section className="auth-card">
          <p className="eyebrow">ENGINEERING INTELLIGENCE PLATFORM</p>
          <h1>{authMode === "register" ? "Create your account." : "Welcome back."}</h1>
          <p className="auth-subtitle">{authMode === "register" ? "Start with your personal engineering workspace." : "Sign in to continue to your workspace."}</p>
          <form onSubmit={submitAuth}>
            {authMode === "register" && <label>Full name<input value={authName} onChange={e=>setAuthName(e.target.value)} autoComplete="name" required minLength={2}/></label>}
            <label>Email address<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} autoComplete="email" required/></label>
            <label>Password<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} autoComplete={authMode === "register" ? "new-password" : "current-password"} required minLength={authMode === "register" ? 10 : 1}/></label>
            {authError && <p className="auth-error">{authError}</p>}
            <button className="auth-submit" type="submit" disabled={authBusy}>{authMode === "register" ? <UserRound size={17}/> : <LogIn size={17}/>} {authBusy ? "Please wait…" : authMode === "register" ? "Create account" : "Sign in"}</button>
          </form>
          <p className="auth-switch">{authMode === "register" ? "Already have an account?" : "New to COREBIT AI?"} <button type="button" onClick={()=>{setAuthMode(authMode === "register" ? "login" : "register");setAuthError("");}}>{authMode === "register" ? "Sign in" : "Create an account"}</button></p>
          <p className="auth-footnote">Secure personal account · Organisation workspaces will be available after verification and approval.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Activity size={20} /></span> COREBIT <b>AI</b></a>
        <div className="status"><span className="dot" /> {serverStatus} <span className="signed-in">{user.full_name}</span><button className="logout-button" onClick={logout}><LogOut size={14}/> Log out</button></div>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">INFRASTRUCTURE INTELLIGENCE</p>
          <h1>Inspect with <span>greater insight.</span></h1>
          <p className="intro">A unified workspace for visual and thermal infrastructure inspections.</p>
        </div>
        <div className="hero-icon"><HardHat size={42} /></div>
      </section>

      <section className="grid">
        <article className="panel camera-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">LIVE VISUAL INSPECTION</p><h2>Camera workspace</h2></div>
            <span className={`pill ${streaming ? "live" : ""}`}><span className="dot" />{streaming ? "STREAMING" : "STANDBY"}</span>
          </div>
          <div className="video-wrap">
            <video ref={videoRef} playsInline muted />
            {!cameraOn && <div className="video-placeholder"><Camera size={36}/><strong>Camera preview</strong><span>Start your camera to begin an inspection</span></div>}
            <div className="video-overlay"><span>COREBIT · LIVE VIEW</span><span>FRAME {frameNumberRef.current}</span></div>
          </div>
          <canvas ref={canvasRef} className="hidden-canvas" />
          <div className="controls">
            {!cameraOn ? <button onClick={startCamera}><Camera size={17}/> Start camera</button> :
              <button className="secondary" onClick={stopCamera}><CircleStop size={17}/> Stop camera</button>}
            {cameraOn && !streaming ? <button onClick={startStream}><Radio size={17}/> Start stream</button> : null}
            {streaming ? <button className="danger" onClick={stopStream}><CircleStop size={17}/> Stop stream</button> : null}
          </div>
          <p className="status-line">{status}</p>
          <div className="metrics">
            <div><strong>{received}</strong><span>Frames received</span></div>
            <div><strong>{streaming ? "Active" : "Idle"}</strong><span>Transport</span></div>
            <div><strong>Pending</strong><span>AI inference</span></div>
          </div>
          <p className="notice">Development mode: frames are transported and acknowledged by the API. No defect-detection model is connected yet.</p>
        </article>

        <aside className="side-column">
          <article className="panel">
            <p className="eyebrow">INSPECTION METHODS</p>
            <h2>Choose your evidence</h2>
            <div className="method"><span className="method-icon"><CloudUpload/></span><div><b>Photo & video upload</b><small>Upload existing inspection evidence</small></div></div>
            <div className="method"><span className="method-icon"><Video/></span><div><b>Continuous camera</b><small>Capture and stream camera frames</small></div></div>
            <div className="method"><span className="method-icon thermal"><Thermometer/></span><div><b>Thermal inspection</b><small>Thermal images and compatible devices</small></div></div>
          </article>
          <article className="panel">
            <p className="eyebrow">INSPECTION COVERAGE</p>
            <h2>Infrastructure assets</h2>
            <div className="asset-list"><span>Buildings</span><span>Bridges</span><span>Roads</span><span>Dams</span></div>
          </article>
          <article className="panel safety">
            <ShieldCheck size={20}/>
            <div><b>Engineering review matters</b><p>AI findings are preliminary evidence and do not certify structural safety.</p></div>
          </article>
        </aside>
      </section>
      <footer>COREBIT AI · MVP DEVELOPMENT BUILD · 0.1.0</footer>
    </main>
  );
}
