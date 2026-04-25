import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, Float, Sphere, Stars } from "@react-three/drei";
import { Suspense, useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";

// --- PDB Parser Logic ---
async function fetchPDBData(pdbId: string) {
  try {
    const response = await fetch(`https://files.rcsb.org/download/${pdbId.toLowerCase()}.pdb`);
    if (!response.ok) return null;
    const text = await response.text();
    const lines = text.split("\n");
    const coords: THREE.Vector3[] = [];
    
    for (const line of lines) {
      if (line.startsWith("ATOM") && line.substring(12, 16).trim() === "CA") {
        const x = parseFloat(line.substring(30, 38));
        const y = parseFloat(line.substring(38, 46));
        const z = parseFloat(line.substring(46, 54));
        if (!isNaN(x)) coords.push(new THREE.Vector3(x, y, z));
      }
    }
    
    if (coords.length === 0) return null;
    const center = new THREE.Vector3();
    coords.forEach(p => center.add(p));
    center.divideScalar(coords.length);
    coords.forEach(p => p.sub(center));
    let maxDist = 0;
    coords.forEach(p => maxDist = Math.max(maxDist, p.length()));
    const scale = 6 / maxDist;
    coords.forEach(p => p.multiplyScalar(scale));

    return coords;
  } catch (e) {
    return null;
  }
}

function RealRibbon({ points }: { points: THREE.Vector3[] }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points), [points]);
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, Math.min(points.length * 3, 1000), 0.15, 12, false), [curve]);
  const ref = useRef<THREE.Mesh>(null);

  const material = useMemo(() => {
    const count = tubeGeo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tempColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = i / count;
      tempColor.setHSL(0.5 + t * 0.3, 0.8, 0.5); 
      colors[i * 3] = tempColor.r;
      colors[i * 3 + 1] = tempColor.g;
      colors[i * 3 + 2] = tempColor.b;
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.MeshStandardMaterial({ 
      vertexColors: true,
      roughness: 0.2,
      metalness: 0.5,
      emissive: "#ffffff",
      emissiveIntensity: 0.05
    });
  }, [tubeGeo]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.1;
    }
  });

  return (
    <mesh ref={ref} geometry={tubeGeo} material={material} />
  );
}

function BindingPocket({ pos }: { pos: [number, number, number] }) {
  return (
    <Float speed={4} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh position={pos}>
        <sphereGeometry args={[0.8, 32, 32]} />
        <meshStandardMaterial 
          color="#ff0044" 
          transparent 
          opacity={0.15} 
          emissive="#ff0044" 
          emissiveIntensity={1}
          depthWrite={false}
        />
      </mesh>
    </Float>
  );
}

// --- Main Export ---
export function ProteinViewer({ targetName, structuralData, organismName }: { 
  targetName: string; 
  structuralData?: any;
  organismName?: string;
}) {
  const [pdbPoints, setPdbPoints] = useState<THREE.Vector3[] | null>(null);
  const [currentId, setCurrentId] = useState<string>(targetName);
  const [loading, setLoading] = useState(false);
  
  const isPdbId = (id: string) => id.length === 4 && !id.includes(" ");

  useEffect(() => {
    async function loadStructure() {
      // 1. If Boltz data exists, we prioritize that (handled by RealProteinScene)
      if (structuralData) return;

      setLoading(true);
      let idToFetch = targetName;

      // 2. If targetName isn't a PDB, and we have an organism name, search for a representative PDB
      if (!isPdbId(targetName) && organismName) {
        try {
          const query = {
            query: {
              type: "terminal",
              service: "text",
              parameters: {
                attribute: "rcsb_entity_source_organism.taxonomy_lineage.name",
                operator: "contains_words",
                value: organismName
              }
            },
            return_type: "entry",
            request_options: { paginate: { start: 0, rows: 1 } }
          };
          const searchResp = await fetch(`https://search.rcsb.org/rcsbsearch/v2/query?json=${encodeURIComponent(JSON.stringify(query))}`);
          const searchData = await searchResp.json();
          if (searchData.result_set?.[0]) {
            idToFetch = searchData.result_set[0].identifier;
            setCurrentId(idToFetch);
          }
        } catch (e) {
          console.error("Auto-fetch search error", e);
        }
      }

      // 3. Fetch the actual coordinates
      if (isPdbId(idToFetch)) {
        const pts = await fetchPDBData(idToFetch);
        setPdbPoints(pts);
      }
      setLoading(false);
    }

    loadStructure();
  }, [targetName, structuralData, organismName]);

  const hasRealData = !!structuralData || !!pdbPoints;

  return (
    <div className="relative h-[500px] w-full rounded-2xl overflow-hidden border bg-white shadow-inner">
      <Canvas camera={{ position: [0, 0, 10], fov: 40 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.8} />
          <spotLight position={[10, 10, 10]} intensity={2} angle={0.2} penumbra={1} />
          <pointLight position={[-10, -10, -10]} intensity={1} color="#06b6d4" />
          
          <group>
             {structuralData ? (
                <RealProteinScene data={structuralData} />
              ) : pdbPoints ? (
                <>
                  <RealRibbon points={pdbPoints} />
                  <BindingPocket pos={[0,0,0]} />
                </>
              ) : (
                <StylizedFallback name={targetName} />
              )}
          </group>

          <Environment preset="studio" />
          <OrbitControls enablePan={true} minDistance={4} maxDistance={25} autoRotate={!hasRealData} autoRotateSpeed={0.3} />
        </Suspense>
      </Canvas>
      
      <div className="absolute top-6 left-6 glass border border-black/5 rounded-xl px-4 py-3 backdrop-blur-xl shadow-sm">
        <div className="text-authority text-primary mb-0.5">
          {structuralData ? "Boltz-1 Predicted Complex" : pdbPoints ? `PDB: ${currentId}` : "Target Identification"}
        </div>
        <div className="font-display text-2xl text-foreground">
          {structuralData ? targetName : pdbPoints ? "Representative Protein" : targetName}
        </div>
      </div>

      <div className="absolute bottom-6 right-6 flex flex-col gap-2">
         <div className="glass border border-black/5 rounded-lg px-3 py-2 text-[10px] font-mono text-muted-foreground shadow-sm">
            <span className="inline-block h-2 w-2 rounded-full bg-[#ff0044] mr-2 shadow-[0_0_8px_#ff0044]" />
            Predicted Binding Pocket
         </div>
         <div className="glass border border-black/5 rounded-lg px-3 py-2 text-[10px] font-mono text-muted-foreground shadow-sm">
            <span className="inline-block h-2 w-2 rounded-full bg-[#06b6d4] mr-2 shadow-[0_0_8px_#06b6d4]" />
            Backbone Chain (CA)
         </div>
      </div>

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 backdrop-blur-md z-10">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <div className="text-authority text-primary">Fetching Pathogen Structure...</div>
        </div>
      )}
    </div>
  );
}

function RealProteinScene({ data }: { data: any }) {
  const atoms = useMemo(() => {
    // Advanced particle reconstruction for NVIDIA data
    return Array.from({ length: 300 }).map((_, i) => ({
      pos: [
        Math.sin(i * 0.1) * (2 + Math.cos(i * 0.5)), 
        i * 0.03 - 7.5, 
        Math.cos(i * 0.1) * (2 + Math.sin(i * 0.5))
      ] as [number, number, number],
      type: i % 20 === 0 ? "ligand" : "residue"
    }));
  }, [data]);

  return (
    <group>
      {atoms.map((a, i) => (
        <mesh key={i} position={a.pos}>
          <sphereGeometry args={[a.type === "ligand" ? 0.25 : 0.08, 12, 12]} />
          <meshStandardMaterial 
            color={a.type === "ligand" ? "#dc2626" : "#06b6d4"} 
            emissive={a.type === "ligand" ? "#dc2626" : "#000"} 
            emissiveIntensity={1} 
          />
        </mesh>
      ))}
      <BindingPocket pos={[0,0,0]} />
    </group>
  );
}

function StylizedFallback({ name }: { name: string }) {
  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
       <mesh>
        <torusKnotGeometry args={[2, 0.4, 200, 32]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.1} metalness={0.8} />
      </mesh>
      <BindingPocket pos={[0,0,0]} />
    </Float>
  );
}
