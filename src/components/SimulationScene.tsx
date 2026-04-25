import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, MeshDistortMaterial, Environment, useGLTF, Clone, Float } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw } from "lucide-react";
import type { Microbe } from "@/lib/microbes";

interface Props {
  microbe: Microbe;
  micValue: number;
}

function DrugMolecules({
  count, target, time, killed, micValue
}: { count: number; target: THREE.Vector3; time: number; killed: boolean; micValue: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const activityScale = Math.max(0.5, Math.min(2.5, 10 / (micValue + 0.1)));

  const seeds = useMemo(
    () => Array.from({ length: count }).map((_, i) => ({
      offset: Math.random() * Math.PI * 2,
      speed: (0.2 + Math.random() * 0.8) * activityScale,
      radius: 6 + Math.random() * 4,
      vSpeed: (Math.random() - 0.5) * 2,
      delay: Math.random() * 2,
    })),
    [count, activityScale]
  );

  useFrame(() => {
    if (!ref.current) return;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const localT = Math.max(0, time - s.delay);
      const progress = Math.min(1, localT * s.speed * 0.2);
      const angle = s.offset + localT * s.speed;

      const r = s.radius * (1 - progress * 0.9);
      const x = Math.cos(angle) * r + target.x;
      const z = Math.sin(angle) * r + target.z;
      const y = Math.sin(localT * 0.5) * s.vSpeed + target.y;

      const drift = killed ? (time - 6) * 0.8 : 0;
      dummy.position.set(x + drift * Math.cos(i), y + drift, z + drift * Math.sin(i));
      dummy.scale.setScalar(0.06);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={2} />
    </instancedMesh>
  );
}

function TargetCellGLB({ microbe, time, lysing }: { microbe: Microbe; time: number; lysing: boolean }) {
  const { scene } = useGLTF("/bacterium.glb");
  const ref = useRef<THREE.Group>(null);
  const lysisProgress = lysing ? Math.min(1, (time - 4) / 6) : 0;

  useFrame(() => {
    if (!ref.current) return;
    ref.current.rotation.y = time * 0.1;
    ref.current.rotation.z = Math.sin(time * 0.5) * 0.1;
    
    if (lysing) {
      const shake = Math.sin(time * 50) * 0.05 * (1 - lysisProgress);
      ref.current.position.set(shake, shake, shake);
      ref.current.scale.setScalar(1.2 + lysisProgress * 0.5);
    } else {
      ref.current.position.set(0,0,0);
      ref.current.scale.setScalar(1.2);
    }
  });

  // Specifically check morphology for procedural fallback
  const isProcedural = microbe.morphology === "coccus" || microbe.morphology === "yeast";

  return (
    <group ref={ref}>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        {isProcedural ? (
          <mesh>
            {microbe.morphology === "coccus" ? (
               <sphereGeometry args={[1.5, 64, 64]} />
            ) : (
               <sphereGeometry args={[1.7, 64, 64]} />
            )}
            <MeshDistortMaterial
              color={`hsl(${microbe.color})`}
              distort={0.3 + lysisProgress}
              speed={2 + lysisProgress * 5}
              transparent={lysisProgress > 0}
              opacity={1 - lysisProgress * 0.9}
            />
          </mesh>
        ) : (
          <group rotation={[0, 0, Math.PI / 2]}>
            <Clone 
              object={scene} 
              scale={2.2}
              inject={
                <meshStandardMaterial 
                  color={`hsl(${microbe.color})`} 
                  transparent={lysisProgress > 0} 
                  opacity={1 - lysisProgress * 0.9} 
                  emissive={lysing ? "#ff0000" : "#000"}
                  emissiveIntensity={lysisProgress * 3}
                  roughness={0.4}
                  metalness={0.3}
                />
              } 
            />
          </group>
        )}
      </Float>

      {/* Explosion Particles */}
      {lysing && Array.from({ length: 50 }).map((_, i) => {
        const a = (i / 50) * Math.PI * 2;
        const b = Math.random() * Math.PI;
        const speed = 3 + Math.random() * 5;
        const d = Math.max(0, time - 4.2) * speed;
        return (
          <mesh key={i} position={[
            Math.cos(a) * Math.sin(b) * d,
            Math.cos(b) * d,
            Math.sin(a) * Math.sin(b) * d
          ]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshStandardMaterial color={`hsl(${microbe.color})`} transparent opacity={1 - lysisProgress} />
          </mesh>
        );
      })}
    </group>
  );
}

function Scene({ microbe, playing, time, killed, micValue }: {
  microbe: Microbe; playing: boolean; time: number; killed: boolean; micValue: number;
}) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <spotLight position={[10, 10, 10]} angle={0.2} penumbra={1} intensity={1.5} />
      <pointLight position={[-10, -10, -10]} color="#06b6d4" intensity={0.5} />
      <TargetCellGLB microbe={microbe} time={time} lysing={time > 4} />
      <DrugMolecules count={100} target={new THREE.Vector3(0,0,0)} time={time} killed={killed} micValue={micValue} />
      <Environment preset="studio" />
      <OrbitControls enablePan={false} minDistance={5} maxDistance={25} />
    </>
  );
}

export function SimulationScene({ microbe, micValue }: Props) {
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const tickRef = useRef<number | null>(null);

  useMemo(() => {
    if (tickRef.current) cancelAnimationFrame(tickRef.current);
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (playing) setTime((t) => (t + dt) % 12); // Loop back to 0 after 12s
      tickRef.current = requestAnimationFrame(loop);
    };
    tickRef.current = requestAnimationFrame(loop);
    return () => { if (tickRef.current) cancelAnimationFrame(tickRef.current); };
  }, [playing]);

  const phase =
    time < 1.5 ? "Drug infusion started" :
    time < 4 ? "Molecular docking in progress" :
    time < 7 ? "Membrane integrity compromised" :
    time < 10 ? "Cellular lysis detected" :
    "Simulation complete: Pathogen neutralized";

  return (
    <div className="relative h-[500px] w-full rounded-2xl overflow-hidden border bg-white shadow-inner">
      <Canvas camera={{ position: [0, 2, 14], fov: 45 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Scene microbe={microbe} playing={playing} time={time} killed={time > 6} micValue={micValue} />
        </Suspense>
      </Canvas>

      <div className="absolute top-6 left-6 right-6 flex items-start justify-between pointer-events-none">
        <div className="glass border border-black/5 rounded-xl px-4 py-3 pointer-events-auto backdrop-blur-xl shadow-sm">
          <div className="text-authority text-primary mb-1">Real-time Simulation Engine</div>
          <div className="font-mono text-sm font-bold text-foreground flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
            t = {time.toFixed(2)}s · {phase}
          </div>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <Button size="icon" variant="outline" className="rounded-full bg-white/80 border-black/5 hover:bg-white" onClick={() => setPlaying(p => !p)}>
            {playing ? <Pause className="h-4 w-4 text-foreground" /> : <Play className="h-4 w-4 text-foreground" />}
          </Button>
          <Button size="icon" variant="outline" className="rounded-full bg-white/80 border-black/5 hover:bg-white" onClick={() => setTime(0)}>
            <RotateCcw className="h-4 w-4 text-foreground" />
          </Button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/5">
        <div className="h-full bg-gradient-primary transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)]" style={{ width: `${(time / 12) * 100}%` }} />
      </div>
    </div>
  );
}
