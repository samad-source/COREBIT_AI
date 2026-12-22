import { motion } from "framer-motion";
import {
  Activity,
  Blocks,
  Cable,
  CheckCircle2,
  Droplets,
  Layers3,
  ScanSearch,
  ShieldCheck,
  Thermometer,
} from "lucide-react";
import type { IntroductionScene } from "./types";

const copy: Record<IntroductionScene, { kicker: string; title: string; accent: string; body: string }> = {
  opening: {
    kicker: "A NEW PERSPECTIVE ON THE BUILT WORLD",
    title: "Structures have stories.",
    accent: "We help you understand them.",
    body: "Meet the intelligence connecting construction data, engineering insight and structural understanding.",
  },
  concrete: {
    kicker: "01 / CONCRETE INTELLIGENCE",
    title: "Know what is happening",
    accent: "inside your concrete.",
    body: "Bring concrete temperature, maturity and strength-development insights into one clear monitoring experience.",
  },
  blueprint: {
    kicker: "02 / ENGINEERING BLUEPRINT INTELLIGENCE",
    title: "See beyond",
    accent: "the blueprint.",
    body: "Connect architectural, structural, electrical and plumbing plans with a richer digital view of the project.",
  },
  inspection: {
    kicker: "03 / INTELLIGENT INSPECTION",
    title: "Turn observations",
    accent: "into useful insight.",
    body: "Bring visual and thermal inspection evidence together to review suspected cracks, moisture and electrical anomalies.",
  },
  reveal: {
    kicker: "ENGINEERING INTELLIGENCE. BUILDING CONFIDENCE.",
    title: "Understand every structure.",
    accent: "Make informed decisions.",
    body: "A connected construction intelligence experience, designed for the people who build and care for our built environment.",
  },
};

function SceneGraphic({ scene }: { scene: IntroductionScene }) {
  if (scene === "opening" || scene === "reveal") {
    return (
      <div className="signal-card signal-card--opening">
        <span className="signal-card__label">STRUCTURAL INTELLIGENCE</span>
        <div className="signal-orbit"><span /><span /><span /></div>
        <div className="signal-card__bottom"><span>COREBIT NETWORK</span><span>CONNECTED</span></div>
      </div>
    );
  }

  if (scene === "concrete") {
    return (
      <div className="data-card">
        <div className="data-card__heading"><Thermometer size={16} /> CONCRETE MONITORING <span className="live-dot">LIVE</span></div>
        <div className="metric-row">
          <div><small>TEMPERATURE</small><strong>28.6°<i>C</i></strong></div>
          <div><small>MATURITY INDEX</small><strong>74.2<em>%</em></strong></div>
        </div>
        <div className="mini-chart">
          {[22, 31, 28, 43, 38, 55, 51, 68, 61, 78, 73, 89].map((height, i) => <span key={i} style={{ height: `${height}%` }} />)}
        </div>
        <div className="data-card__foot"><Activity size={13} /> STRENGTH DEVELOPMENT TREND</div>
      </div>
    );
  }

  if (scene === "blueprint") {
    return (
      <div className="blueprint-card">
        <div className="blueprint-card__top"><span>STRUCTURAL PLAN / A-204</span><Layers3 size={15} /></div>
        <div className="blueprint-card__drawing">
          <div className="plan-room plan-room--one" /><div className="plan-room plan-room--two" />
          <div className="plan-room plan-room--three" /><div className="plan-line" />
          <span className="plan-point plan-point--one" /><span className="plan-point plan-point--two" />
          <span className="plan-dimension">8.40 m</span>
        </div>
        <div className="blueprint-card__foot"><Blocks size={14} /> 2D PLAN → 3D MODEL</div>
      </div>
    );
  }

  return (
    <div className="inspection-card">
      <div className="inspection-card__top"><ScanSearch size={16} /> INSPECTION OVERLAY <span>ANALYSIS VIEW</span></div>
      <div className="thermal-map">
        <div className="thermal-map__shape" />
        <span className="thermal-marker thermal-marker--one"><i /></span>
        <span className="thermal-marker thermal-marker--two"><i /></span>
        <span className="thermal-marker thermal-marker--three"><i /></span>
        <div className="thermal-map__scan" />
      </div>
      <div className="inspection-tags"><span><Droplets size={12} /> MOISTURE</span><span><Cable size={12} /> ELECTRICAL</span><span><ShieldCheck size={12} /> STRUCTURAL</span></div>
    </div>
  );
}

export function SceneContent({ scene }: { scene: IntroductionScene }) {
  const item = copy[scene];
  return (
    <motion.div
      className={`scene-content scene-content--${scene}`}
      initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -18, filter: "blur(6px)" }}
      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="scene-content__copy">
        <div className="eyebrow"><span className="eyebrow__line" />{item.kicker}</div>
        <h1>{item.title}<br /><span>{item.accent}</span></h1>
        <p>{item.body}</p>
        {scene === "reveal" && (
          <div className="reveal-proof">
            <span><CheckCircle2 size={15} /> MONITOR</span>
            <span><CheckCircle2 size={15} /> INTERPRET</span>
            <span><CheckCircle2 size={15} /> UNDERSTAND</span>
          </div>
        )}
      </div>
      <div className="scene-content__visual">
        <SceneGraphic scene={scene} />
      </div>
    </motion.div>
  );
}