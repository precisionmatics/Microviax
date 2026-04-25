import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, MeshDistortMaterial, Environment, useGLTF, Clone } from "@react-three/drei";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Microbe } from "@/lib/microbes";

interface Microbe3DProps {
  microbe?: Microbe;
  className?: string;
  interactive?: boolean;
}

// --- Realistic Bacterium Model (Horizontal) ---
function BacteriumModel({ color }: { color: string }) {
  const { scene } = useGLTF("/bacterium.glb");
  const ref = useRef<THREE.Group>(null);
  
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.15;
      ref.current.position.y = Math.sin(clock.getElapsedTime() * 0.5) * 0.1;
    }
  });

  return (
    <group ref={ref} scale={1.2} rotation={[0, 0, Math.PI / 2]}>
      <Clone object={scene} inject={<meshStandardMaterial color={`hsl(${color})`} roughness={0.4} metalness={0.2} />} />
    </group>
  );
}

function RodCell({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.getElapsedTime() * 0.15;
    ref.current.position.y = Math.sin(clock.getElapsedTime() * 0.6) * 0.05;
  });
  return (
    <group ref={ref} rotation={[0, 0, Math.PI / 2]} scale={0.5}>
      <mesh>
        <capsuleGeometry args={[1.1, 2.4, 32, 64]} />
        <MeshDistortMaterial
          color={`hsl(${color})`}
          roughness={0.3}
          metalness={0.1}
          transparent
          opacity={0.35}
          distort={0.18}
          speed={1.2}
        />
      </mesh>
      <mesh scale={0.86}>
        <capsuleGeometry args={[1.1, 2.4, 24, 48]} />
        <meshStandardMaterial color={`hsl(${color})`} roughness={0.55} metalness={0.05} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function CoccusCluster({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.18;
  });
  const positions: [number, number, number][] = [
    [0, 0, 0], [1.3, 0.3, 0.2], [-1.1, 0.5, 0.4],
    [0.6, -1.1, -0.3], [-0.7, -1.0, 0.5], [0.2, 1.2, -0.6],
    [1.0, -0.6, 1.0], [-1.2, -0.4, -0.8],
  ];
  return (
    <group ref={ref}>
      {positions.map((p, i) => (
        <Float key={i} speed={1 + (i % 3) * 0.2} rotationIntensity={0.2} floatIntensity={0.2}>
          <mesh position={p}>
            <sphereGeometry args={[0.7, 48, 48]} />
            <MeshDistortMaterial color={`hsl(${color})`} roughness={0.35} metalness={0.15} transparent opacity={0.85} distort={0.22} speed={1.5} />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function YeastCell({ color }: { color: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.getElapsedTime() * 0.12;
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[1.4, 64, 64]} />
        <MeshDistortMaterial color={`hsl(${color})`} roughness={0.3} metalness={0.1} transparent opacity={0.75} distort={0.15} speed={1} />
      </mesh>
      <mesh position={[1.4, 0.6, 0.4]}>
        <sphereGeometry args={[0.7, 48, 48]} />
        <MeshDistortMaterial color={`hsl(${color})`} transparent opacity={0.85} distort={0.18} speed={1.2} />
      </mesh>
    </group>
  );
}

function MicrobeMesh({ microbe }: { microbe: Microbe }) {
  if (microbe.morphology === "rod") {
    return <BacteriumModel color={microbe.color} />;
  }
  if (microbe.morphology === "coccus") return <CoccusCluster color={microbe.color} />;
  if (microbe.morphology === "yeast") return <YeastCell color={microbe.color} />;
  return <RodCell color={microbe.color} />;
}

const DEFAULT_MICROBE: Microbe = {
  id: "ecoli", name: "E. coli", scientific: "Escherichia coli",
  category: "bacteria", gram: "negative", morphology: "rod",
  color: "186 90% 50%", threat: "high", diseases: [], about: "", strains: [],
};

export function Microbe3D({ microbe = DEFAULT_MICROBE, className, interactive = true }: Microbe3DProps) {
  return (
    <div className={className}>
      <Canvas camera={{ position: [0, 0, 16], fov: 40 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <ambientLight intensity={1.5} />
          <pointLight position={[10, 10, 10]} intensity={2} />
          <pointLight position={[-10, -10, -10]} intensity={1} color="#06b6d4" />
          <MicrobeMesh microbe={microbe} />
          <Environment preset="city" />
          {interactive && (
            <OrbitControls
              enablePan={false}
              enableZoom
              minDistance={4}
              maxDistance={60}
              autoRotate
              autoRotateSpeed={0.6}
            />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/bacterium.glb");
