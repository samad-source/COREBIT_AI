import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { IntroductionScene } from "./types";

function Building({ scene, motionEnabled }: { scene: IntroductionScene; motionEnabled: boolean }) {
  const group = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!motionEnabled) return;
    if (group.current) {
      group.current.rotation.y += delta * 0.075;
      group.current.position.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.055;
    }
    if (scan.current) {
      scan.current.position.y = -1.35 + ((state.clock.elapsedTime * 0.55) % 2.7);
    }
  });

  const cyan = scene === "blueprint" || scene === "inspection" ? "#55d9ff" : "#42b9e9";
  const wireframe = scene === "blueprint";

  return (
    <group ref={group}>
      <mesh position={[0, -1.38, 0]} receiveShadow>
        <cylinderGeometry args={[2.05, 2.2, 0.12, 64]} />
        <meshStandardMaterial color="#0a2638" metalness={0.7} roughness={0.38} />
      </mesh>

      {/* Main tower */}
      <mesh position={[0, 0.05, 0]} castShadow>
        <boxGeometry args={[1.55, 2.75, 1.25]} />
        <meshStandardMaterial
          color={wireframe ? "#0b2a3e" : "#102f43"}
          metalness={0.58}
          roughness={0.32}
          emissive={cyan}
          emissiveIntensity={wireframe ? 0.16 : 0.055}
          wireframe={wireframe}
          transparent={wireframe}
          opacity={wireframe ? 0.92 : 1}
        />
      </mesh>

      {/* Side wing */}
      <mesh position={[1.02, -0.35, -0.05]} castShadow>
        <boxGeometry args={[0.48, 1.95, 1.12]} />
        <meshStandardMaterial color="#16415a" metalness={0.48} roughness={0.3} />
      </mesh>

      {/* Floor bands */}
      {Array.from({ length: 8 }, (_, index) => (
        <mesh key={index} position={[0, -1.13 + index * 0.34, 0.635]}>
          <boxGeometry args={[1.58, 0.018, 0.025]} />
          <meshBasicMaterial color={cyan} transparent opacity={0.8} />
        </mesh>
      ))}

      {/* Window strips */}
      {Array.from({ length: 6 }, (_, index) => (
        <mesh key={`window-${index}`} position={[-0.42 + index * 0.17, 0.05, 0.635]}>
          <boxGeometry args={[0.075, 2.35, 0.018]} />
          <meshBasicMaterial color="#63dfff" transparent opacity={0.34} />
        </mesh>
      ))}

      {/* Scanning beam */}
      <mesh ref={scan} position={[0, -1.2, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[2.5, 0.018, 2.1]} />
        <meshBasicMaterial color="#48d8ff" transparent opacity={0.62} />
      </mesh>

      {/* Sensor nodes */}
      {[
        [-0.8, -0.7, 0.68],
        [0.72, 0.48, 0.68],
        [0.98, -0.8, 0.5],
        [-0.5, 1.12, 0.5],
      ].map((position, index) => (
        <Float key={index} speed={1.5 + index * 0.2} floatIntensity={0.12}>
          <mesh position={position as [number, number, number]}>
            <sphereGeometry args={[0.045, 16, 16]} />
            <meshBasicMaterial color="#8cecff" />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function BlueprintLines() {
  const points = [
    new THREE.Vector3(-2.1, -1.35, -0.7),
    new THREE.Vector3(-2.1, 1.35, -0.7),
    new THREE.Vector3(2.1, 1.35, -0.7),
    new THREE.Vector3(2.1, -1.35, -0.7),
    new THREE.Vector3(-2.1, -1.35, -0.7),
  ];
  return <Line points={points} color="#3ebeea" lineWidth={1} transparent opacity={0.55} />;
}

export function BuildingVisual({ scene, motionEnabled = true }: { scene: IntroductionScene; motionEnabled?: boolean }) {
  return (
    <div className="building-visual" aria-hidden="true">
      <div className="building-visual__halo" />
      <Canvas
        camera={{ position: [4.3, 2.5, 5.3], fov: 38 }}
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 6, 5]} intensity={2.1} color="#d8f6ff" />
        <pointLight position={[-3, 1, 3]} intensity={24} color="#159bd0" />
        <pointLight position={[2, -1, -3]} intensity={15} color="#0876a5" />
        <Sparkles count={scene === "reveal" ? 65 : 38} scale={[5.8, 4, 4]} size={1.8} speed={motionEnabled ? 0.25 : 0} color="#66dfff" />
        <Building scene={scene} motionEnabled={motionEnabled} />
        {scene === "blueprint" && <BlueprintLines />}
      </Canvas>
      <div className="building-visual__floor" />
    </div>
  );
}