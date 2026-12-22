import { useState } from "react";
import { CorebitIntroduction } from "./introduction/CorebitIntroduction";

export default function App() {
  const [showIntro, setShowIntro] = useState(true);

  if (showIntro) {
    return (
      <CorebitIntroduction
        onEnter={() => setShowIntro(false)}
        onSkip={() => setShowIntro(false)}
      />
    );
  }

  return (
    <main className="demo-workspace">
      <div className="demo-workspace__topbar">
        <span className="brand-mark">C</span>
        <strong>COREBIT AI</strong>
        <button className="replay-button" onClick={() => setShowIntro(true)}>
          Replay introduction
        </button>
      </div>
      <section className="demo-workspace__content">
        <span className="eyebrow">WORKSPACE PREVIEW</span>
        <h1>Welcome to your construction intelligence workspace.</h1>
        <p>
          Replace this demo screen with your existing COREBIT AI dashboard.
          The introduction component does not require you to rebuild your app.
        </p>
      </section>
    </main>
  );
}