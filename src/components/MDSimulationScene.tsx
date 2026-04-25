import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Line, useGLTF, useAnimations } from "@react-three/drei";
import { useRef, useMemo, useState, useEffect, Suspense } from "react";
import * as THREE from "three";
import type { Microbe } from "@/lib/microbes";

const BOX = 16;
const HALF = BOX / 2;

function wrap(v: number) {
  if (v > HALF) return v - BOX;
  if (v < -HALF) return v + BOX;
  return v;
}

// ── Simulation box wireframe ────────────────────────────────────────────────

function SimBox() {
  const pts: [number, number, number][] = [
    [-HALF,-HALF,-HALF],[HALF,-HALF,-HALF],[HALF,-HALF,-HALF],[HALF,HALF,-HALF],
    [HALF,HALF,-HALF],[-HALF,HALF,-HALF],[-HALF,HALF,-HALF],[-HALF,-HALF,-HALF],
    [-HALF,-HALF,HALF],[HALF,-HALF,HALF],[HALF,-HALF,HALF],[HALF,HALF,HALF],
    [HALF,HALF,HALF],[-HALF,HALF,HALF],[-HALF,HALF,HALF],[-HALF,-HALF,HALF],
    [-HALF,-HALF,-HALF],[-HALF,-HALF,HALF],[HALF,-HALF,-HALF],[HALF,-HALF,HALF],
    [HALF,HALF,-HALF],[HALF,HALF,HALF],[-HALF,HALF,-HALF],[-HALF,HALF,HALF],
  ];
  return <Line points={pts as any} color="#94a3b8" lineWidth={0.6} segments />;
}

// ── Water (Brownian, instanced) ─────────────────────────────────────────────

function Water() {
  const COUNT = 200;
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particles = useMemo(() =>
    Array.from({ length: COUNT }, () => ({
      pos: new THREE.Vector3((Math.random()-0.5)*BOX,(Math.random()-0.5)*BOX,(Math.random()-0.5)*BOX),
      vel: new THREE.Vector3((Math.random()-0.5)*0.03,(Math.random()-0.5)*0.03,(Math.random()-0.5)*0.03),
    }))
  , []);

  useFrame(() => {
    if (!ref.current) return;
    particles.forEach((p, i) => {
      p.vel.x += (Math.random()-0.5)*0.004;
      p.vel.y += (Math.random()-0.5)*0.004;
      p.vel.z += (Math.random()-0.5)*0.004;
      p.vel.clampLength(0, 0.05);
      p.pos.addScaledVector(p.vel, 1);
      p.pos.x = wrap(p.pos.x); p.pos.y = wrap(p.pos.y); p.pos.z = wrap(p.pos.z);
      if (p.pos.lengthSq() < 9) { p.pos.normalize().multiplyScalar(3.2); }
      dummy.position.copy(p.pos);
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]}>
      <sphereGeometry args={[0.1, 5, 5]} />
      <meshPhongMaterial color="#3b82f6" transparent opacity={0.35} />
    </instancedMesh>
  );
}

// ── Ions ────────────────────────────────────────────────────────────────────

function Ions() {
  const ions = useMemo(() => [
    ...Array.from({length:10}, () => ({ color:"#f59e0b", emissive:"#d97706", size:0.20 })),
    ...Array.from({length:10}, () => ({ color:"#22c55e", emissive:"#16a34a", size:0.22 })),
    ...Array.from({length: 5}, () => ({ color:"#f97316", emissive:"#c2410c", size:0.18 })),
  ].map(ion => ({
    ...ion,
    pos: new THREE.Vector3((Math.random()-0.5)*BOX*0.9,(Math.random()-0.5)*BOX*0.9,(Math.random()-0.5)*BOX*0.9),
    vel: new THREE.Vector3((Math.random()-0.5)*0.018,(Math.random()-0.5)*0.018,(Math.random()-0.5)*0.018),
  })), []);

  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    ions.forEach((ion, i) => {
      ion.vel.x += (Math.random()-0.5)*0.003;
      ion.vel.y += (Math.random()-0.5)*0.003;
      ion.vel.z += (Math.random()-0.5)*0.003;
      ion.vel.clampLength(0, 0.03);
      ion.pos.addScaledVector(ion.vel, 1);
      if (Math.abs(ion.pos.x)>HALF) ion.vel.x*=-1;
      if (Math.abs(ion.pos.y)>HALF) ion.vel.y*=-1;
      if (Math.abs(ion.pos.z)>HALF) ion.vel.z*=-1;
      if (ion.pos.lengthSq() < 12) { ion.vel.copy(ion.pos).normalize().multiplyScalar(0.025); }
      refs.current[i]?.position.copy(ion.pos);
    });
  });

  return (
    <>
      {ions.map((ion, i) => (
        <mesh key={i} ref={el => { refs.current[i] = el; }} position={ion.pos.toArray() as [number,number,number]}>
          <sphereGeometry args={[ion.size, 10, 10]} />
          <meshPhongMaterial color={ion.color} emissive={ion.emissive} emissiveIntensity={0.6} />
        </mesh>
      ))}
    </>
  );
}

// ── Drug molecules ──────────────────────────────────────────────────────────

interface DrugAtom { offset: [number,number,number]; color: string; r: number }

function DrugMolecule({ initPos, micValue, atoms }: {
  initPos: THREE.Vector3; micValue: number; atoms: DrugAtom[];
}) {
  const gRef = useRef<THREE.Group>(null);
  const pos = useRef(initPos.clone());
  const docked = useRef(false);
  const dockTarget = useRef(initPos.clone().normalize().multiplyScalar(2.8 + Math.random()*0.4));

  useFrame(({ clock }) => {
    if (!gRef.current) return;
    const t = clock.getElapsedTime();
    if (!docked.current) {
      const to = dockTarget.current.clone().sub(pos.current);
      if (to.length() < 0.06) { docked.current = true; }
      else {
        const spd = 0.012 * Math.max(0.5, Math.min(2.5, 4 / (micValue + 0.1)));
        pos.current.addScaledVector(to.normalize(), spd);
        pos.current.x += (Math.random()-0.5)*0.025;
        pos.current.y += (Math.random()-0.5)*0.025;
        pos.current.z += (Math.random()-0.5)*0.025;
      }
    } else {
      pos.current.x += (Math.random()-0.5)*0.004;
      pos.current.y += (Math.random()-0.5)*0.004;
      pos.current.z += (Math.random()-0.5)*0.004;
    }
    gRef.current.position.copy(pos.current);
    gRef.current.rotation.y = t * 0.4;
    gRef.current.rotation.z = t * 0.2;
  });

  return (
    <group ref={gRef}>
      {atoms.map((a, i) => (
        <mesh key={i} position={a.offset}>
          <sphereGeometry args={[a.r, 10, 10]} />
          <meshPhongMaterial color={a.color} emissive={a.color} emissiveIntensity={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function DrugCloud({ micValue, heavyAtoms, aromaticAtoms }: {
  micValue: number; heavyAtoms: number; aromaticAtoms: number;
}) {
  const COUNT = Math.min(14, Math.max(4, Math.round(8 / (micValue + 0.1))));
  const atoms: DrugAtom[] = useMemo(() => {
    const list: DrugAtom[] = [{ offset: [0,0,0], color:"#ef4444", r:0.38 }];
    const n = Math.min(6, Math.round(heavyAtoms / 3));
    for (let j = 0; j < n; j++) {
      const a = (j/n)*Math.PI*2;
      const ring = aromaticAtoms > 0 && j < 3;
      list.push({
        offset: [Math.cos(a)*0.52, Math.sin(a)*0.28, Math.sin(a+0.8)*0.38] as [number,number,number],
        color: ring ? "#818cf8" : j%2===0 ? "#34d399" : "#f59e0b",
        r: ring ? 0.25 : 0.20,
      });
    }
    return list;
  }, [heavyAtoms, aromaticAtoms]);

  const inits = useMemo(() =>
    Array.from({length: COUNT}, () => {
      const phi = Math.acos(2*Math.random()-1), theta = Math.random()*Math.PI*2;
      const r = 5.5 + Math.random()*3;
      return new THREE.Vector3(r*Math.sin(phi)*Math.cos(theta), r*Math.sin(phi)*Math.sin(theta), r*Math.cos(phi));
    })
  , [COUNT]);

  return <>{inits.map((pos, i) => <DrugMolecule key={i} initPos={pos} micValue={micValue} atoms={atoms} />)}</>;
}

// ── E. coli GLB model ───────────────────────────────────────────────────────

function EcoliModel() {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF("/ecoli_animation.glb");
  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const first = Object.values(actions)[0];
    first?.reset().play();
  }, [actions]);

  // Hide the second E. coli cell (Object_13) after the primitive mounts.
  // Using useEffect keeps the scene graph intact so animations stay working.
  useEffect(() => {
    if (!group.current) return;
    group.current.traverse((node) => {
      if (node.name === "Object_13" || node.name === "Object_11" || node.name === "Object_12") {
        node.visible = false;
      }
    });
  }, []);

  const cloned = useMemo(() => scene.clone(), [scene]);

  return <primitive ref={group} object={cloned} scale={1.8} />;
}

// ── Phase overlay ───────────────────────────────────────────────────────────

const PHASES = [
  "Initialising simulation box…",
  "Equilibrating solvent & ions…",
  "Drug molecules diffusing toward cell…",
  "Docking at target membrane site…",
  "Interaction complete — generating prediction…",
];

// ── Scene ───────────────────────────────────────────────────────────────────

interface SceneProps {
  micValue: number; heavyAtoms: number; aromaticAtoms: number;
  setPhase: (p: number) => void;
}

function Scene({ micValue, heavyAtoms, aromaticAtoms, setPhase }: SceneProps) {
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (t < 2) setPhase(0);
    else if (t < 5) setPhase(1);
    else if (t < 12) setPhase(2);
    else if (t < 18) setPhase(3);
    else setPhase(4);
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[10, 12, 8]} intensity={1.2} />
      <pointLight position={[-8, -6, -8]} intensity={0.5} color="#60a5fa" />

      <SimBox />
      <Suspense fallback={null}><EcoliModel /></Suspense>
      <Water />
      <Ions />
      <DrugCloud micValue={micValue} heavyAtoms={heavyAtoms} aromaticAtoms={aromaticAtoms} />

      <OrbitControls enableZoom autoRotate autoRotateSpeed={0.4} maxDistance={28} minDistance={6} />
    </>
  );
}

// ── Export ──────────────────────────────────────────────────────────────────

interface MDProps {
  microbe: Microbe;
  micValue?: number;
  heavyAtoms?: number;
  aromaticAtoms?: number;
  drugName?: string;
}

export function MDSimulationScene({ microbe, micValue = 1, heavyAtoms = 20, aromaticAtoms = 6, drugName }: MDProps) {
  const [phase, setPhase] = useState(0);

  return (
    <div className="w-full h-[520px] rounded-2xl overflow-hidden bg-white border border-slate-200 relative select-none shadow-sm">
      {/* Legend */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
        {[
          { label:"H₂O",       bg:"bg-blue-50",   text:"text-blue-600",   border:"border-blue-200" },
          { label:"Na⁺",       bg:"bg-amber-50",  text:"text-amber-600",  border:"border-amber-200" },
          { label:"Cl⁻",       bg:"bg-green-50",  text:"text-green-600",  border:"border-green-200" },
          { label:"Mg²⁺",      bg:"bg-orange-50", text:"text-orange-600", border:"border-orange-200" },
          { label: drugName ?? "Drug", bg:"bg-red-50", text:"text-red-600", border:"border-red-200" },
        ].map(({ label, bg, text, border }) => (
          <span key={label} className={`text-[10px] font-mono ${bg} ${text} px-2 py-0.5 rounded-full border ${border} shadow-sm`}>
            {label}
          </span>
        ))}
      </div>

      {/* Organism label */}
      <div className="absolute top-3 right-3 z-10 text-[10px] font-mono text-slate-500 bg-white/80 px-2 py-1 rounded-lg border border-slate-200 shadow-sm">
        <em>{microbe.scientific}</em>
      </div>

      <Canvas camera={{ position: [14, 9, 14], fov: 42 }} gl={{ antialias: true }}
        style={{ background: "white" }}>
        <Scene micValue={micValue} heavyAtoms={heavyAtoms} aromaticAtoms={aromaticAtoms} setPhase={setPhase} />
      </Canvas>

      {/* Phase status */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
        <span className="text-[11px] font-mono text-slate-600 bg-white/90 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm">
          {PHASES[Math.min(phase, PHASES.length - 1)]}
        </span>
        <span className="text-[10px] font-mono text-slate-400">DRAG · ZOOM</span>
      </div>
    </div>
  );
}
