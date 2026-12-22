# COREBIT AI — 30-second cinematic introduction

A code-rendered React + TypeScript onboarding experience. It does **not** use a pre-rendered or AI-generated video. The building is rendered in real time with React Three Fiber / Three.js; typography, transitions, HUD elements, progress and scene graphics are rendered with React, Framer Motion and CSS.

## Included

- Five timed scenes across a 30-second sequence.
- Procedural 3D building, lighting, sensor nodes, scan beam and particles.
- Concrete monitoring visual, blueprint visual and inspection visual.
- Skip, pause/resume, progress indicator and final Enter COREBIT AI action.
- Responsive desktop/mobile layout and reduced-motion CSS support.
- Replay example in the demo workspace.

## Run the demo

Requires Node.js 18.18+ (Node 20 LTS recommended).

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Integrate into an existing COREBIT AI React application

Copy `src/introduction/` and the relevant rules from `src/styles.css` into your app. Install the dependencies listed in `package.json`:

```bash
npm install framer-motion three @react-three/fiber @react-three/drei lucide-react
npm install -D @types/three
```

Mount the introduction at the application entry point or route. The component is intentionally controlled by callbacks so it does not take over your routing or dashboard:

```tsx
import { useState } from "react";
import { CorebitIntroduction } from "./introduction/CorebitIntroduction";

export function AppEntry() {
  const [showIntroduction, setShowIntroduction] = useState(true);

  if (showIntroduction) {
    return (
      <CorebitIntroduction
        onSkip={() => setShowIntroduction(false)}
        onEnter={() => setShowIntroduction(false)}
      />
    );
  }

  return <YourExistingCorebitDashboard />;
}
```

For React Router, replace the callback body with your existing `navigate("/dashboard")`. For Next.js, add `"use client"` at the top of `CorebitIntroduction.tsx` and ensure the Three.js component is client-rendered.

## Every user / every application opening

The component itself does not store a "seen introduction" flag. It plays whenever it is mounted. To show it on every fresh app opening, mount it at your app-entry route before rendering the dashboard. Do not mount it inside each dashboard page or every route transition.

If the app has authentication, keep the existing auth flow and mount the introduction after session restoration / sign-in, before the workspace. If the intro should appear before sign-in, mount it at the public entry route instead.

## Timeline

| Time | Scene |
|---|---|
| 00:00–00:05.5 | Opening — structures have stories |
| 00:05.5–00:12 | Concrete Intelligence |
| 00:12–00:19 | Engineering Blueprint Intelligence |
| 00:19–00:25 | Intelligent Inspection |
| 00:25–00:30 | COREBIT AI brand reveal |

## Notes

- Scene metrics are illustrative UI graphics, not live sensor readings. Replace them with actual project data only if you deliberately want a live-data version.
- Inspection highlights are conceptual visual markers, not actual defect detections.
- The Google Fonts import is optional; remove it if your deployment requires fully self-hosted fonts.
- On lower-powered mobile devices, the Canvas uses a capped device-pixel ratio and low-power WebGL preference. If your target devices struggle, reduce the Sparkles count or provide a static CSS fallback.
- This package is a standalone demo and drop-in component, not a modification to an existing COREBIT AI repository. No existing dashboard files are overwritten.
