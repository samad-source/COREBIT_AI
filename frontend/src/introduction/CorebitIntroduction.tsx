import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, AudioLines, ChevronRight, SkipForward } from "lucide-react";
import { BuildingVisual } from "./BuildingVisual";
import { SceneContent } from "./SceneContent";
import type { CorebitIntroductionProps, IntroductionScene } from "./types";

const TOTAL_MS = 30_000;
const SCENES: { start: number; end: number; scene: IntroductionScene }[] = [
  { start: 0, end: 5_500, scene: "opening" },
  { start: 5_500, end: 12_000, scene: "concrete" },
  { start: 12_000, end: 19_000, scene: "blueprint" },
  { start: 19_000, end: 25_000, scene: "inspection" },
  { start: 25_000, end: TOTAL_MS, scene: "reveal" },
];

export function CorebitIntroduction({
  onEnter,
  onSkip,
  brandName = "COREBIT AI",
}: CorebitIntroductionProps) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const scene = useMemo(
    () => SCENES.find((item) => elapsed >= item.start && elapsed < item.end)?.scene ?? "reveal",
    [elapsed],
  );
  const isFinished = elapsed >= TOTAL_MS;
  const progress = Math.min(100, (elapsed / TOTAL_MS) * 100);

  useEffect(() => {
    if (paused || isFinished) return;
    let frame = 0;
    let start = 0;
    let previous = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const delta = now - start;
      if (delta - previous >= 70 || delta >= TOTAL_MS) {
        setElapsed(Math.min(delta, TOTAL_MS));
        previous = delta;
      }
      if (delta < TOTAL_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, isFinished]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onSkip?.();
      if (event.key === " " && event.target === document.body) {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onSkip]);

  const enter = () => onEnter();
  const skip = () => onSkip ? onSkip() : onEnter();

  return (
    <main className={`corebit-intro${reducedMotion ? " corebit-intro--reduced" : ""}`}>
      <div className="intro-noise" />
      <div className="intro-grid" />
      <div className="intro-glow intro-glow--left" />
      <div className="intro-glow intro-glow--right" />

      <header className="intro-header">
        <a className="intro-brand" href="#intro" aria-label={`${brandName} introduction`}>
          <img className="intro-brand__logo" src="/corebit-ai-logo.png" alt="COREBIT AI — Democratizing structural intelligence"/>
        </a>
        <div className="intro-header__right">
          <span className="intro-status"><i /> SYSTEM INTRODUCTION</span>
          {!isFinished && (
            <button className="intro-skip" onClick={skip}>
              <span>Skip intro</span><SkipForward size={15} />
            </button>
          )}
        </div>
      </header>

      <section className="intro-stage" aria-live="polite" aria-atomic="true">
        <div className="intro-stage__visual">
          <BuildingVisual scene={scene} motionEnabled={!reducedMotion} />
        </div>
        <AnimatePresence mode="wait">
          <SceneContent key={scene} scene={scene} />
        </AnimatePresence>
      </section>

      <footer className="intro-footer">
        <div className="intro-footer__meta">
          <div className="intro-scene-count">0{SCENES.findIndex((item) => item.scene === scene) + 1}<span> / 05</span></div>
          <div className="intro-progress-wrap">
            <div className="intro-progress-track"><motion.div className="intro-progress-fill" animate={{ width: `${progress}%` }} transition={{ duration: 0.15 }} /></div>
            <span>{isFinished ? "INTRODUCTION COMPLETE" : "DISCOVER COREBIT AI"}</span>
          </div>
        </div>
        <div className="intro-footer__actions">
          {!isFinished ? (
            <button className="intro-pause" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Resume introduction" : "Pause introduction"}>
              <AudioLines size={16} /><span>{paused ? "Resume" : "Playing"}</span>
            </button>
          ) : (
            <motion.button
              className="intro-enter"
              onClick={enter}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              Enter COREBIT AI <ArrowRight size={17} />
            </motion.button>
          )}
        </div>
      </footer>

      {paused && !isFinished && (
        <div className="intro-paused" role="status">
          <span>INTRODUCTION PAUSED</span>
          <button onClick={() => setPaused(false)}>Resume <ChevronRight size={15} /></button>
        </div>
      )}
    </main>
  );
}