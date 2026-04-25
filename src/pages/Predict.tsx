import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MICROBES, ASSAYS, SAMPLE_DRUGS, type Microbe, type Strain } from "@/lib/microbes";
import { Microbe3D } from "@/components/Microbe3D";
import { MDSimulationScene } from "@/components/MDSimulationScene";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Beaker, Check, Loader2, FileUp, Search, Database, FlaskConical, Droplets, Thermometer, Waves } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function Predict() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialId = params.get("microbe");

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [microbe, setMicrobe] = useState<Microbe | null>(
    initialId ? MICROBES.find(m => m.id === initialId) ?? null : null
  );
  const [strain, setStrain] = useState<Strain | null>(null);
  const [assay, setAssay] = useState<string>("mic");
  const [drugName, setDrugName] = useState("");
  const [smiles, setSmiles] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingPubChem, setFetchingPubChem] = useState(false);
  const [cidInput, setCidInput] = useState("");
  const [inputMode, setInputMode] = useState<"manual" | "pubchem" | "upload">("manual");

  // --- Advanced Lab Environment State ---
  const [temp, setTemp] = useState(37);
  const [ph, setPh] = useState(7.4);
  const [media, setMedia] = useState("Mueller-Hinton Broth");
  const [atmosphere, setAtmosphere] = useState("Aerobic");
  const [salinity, setSalinity] = useState(0.15); // Molar (NaCl)
  const [dosage, setDosage] = useState(10); // µg/mL
  const [hydration, setHydration] = useState(100); // %

  useEffect(() => {
    if (initialId && microbe && step === 1) setStep(2);
  }, [initialId, microbe, step]);

  async function fetchFromPubChem(cid: string) {
    const cleanCid = cid.trim();
    if (!cleanCid) return;
    setFetchingPubChem(true);
    try {
      const resp = await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cleanCid}/property/CanonicalSMILES,IsomericSMILES,IUPACName/JSON`);
      if (!resp.ok) throw new Error("Fetch failed");
      const data = await resp.json();
      if (data?.PropertyTable?.Properties?.[0]) {
        const prop = data.PropertyTable.Properties[0];
        const smilesKey = Object.keys(prop).find(k => k.toLowerCase().includes("smiles"));
        const retrievedSmiles = smilesKey ? String(prop[smilesKey]).trim() : "";
        if (retrievedSmiles) {
          setSmiles(retrievedSmiles);
          setDrugName(prop.IUPACName || `PubChem CID ${cleanCid}`);
          toast.success("Structure retrieved from PubChem");
          setTimeout(() => setInputMode("manual"), 100);
        }
      }
    } catch (e) { toast.error("PubChem API error"); } finally { setFetchingPubChem(false); }
  }

  const handlePubChemSearch = (e?: React.FormEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    fetchFromPubChem(cidInput);
  };

  function handleSdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const lines = content.split('\n');
      setDrugName(file.name.replace('.sdf', ''));
      const smilesLine = lines.find(l => l.includes('SMILES'));
      if (smilesLine && lines[lines.indexOf(smilesLine)+1]) setSmiles(lines[lines.indexOf(smilesLine)+1].trim());
      else toast.info("SDF uploaded. Please manually verify SMILES.");
    };
    reader.readAsText(file);
  }

  async function runPrediction() {
    if (!microbe || !strain || !smiles.trim()) {
      toast.error("Please complete all steps");
      return;
    }
    setLoading(true);
    try {
      const minDisplay = new Promise<void>(resolve => setTimeout(resolve, 8000));
      const [{ data, error }] = await Promise.all([
        supabase.functions.invoke("predict-mic", {
          body: {
            smiles: smiles.trim(),
            drugName: drugName || "Candidate",
            organism: `${microbe.name} (${microbe.scientific})`,
            strain: `${strain.name}${strain.resistance.length ? ` — resistant to ${strain.resistance.join(", ")}` : ""}`,
            assay,
            environment: {
              temperature: `${temp}°C`, ph, media, atmosphere,
              salinity: `${salinity}M NaCl`, dosage: `${dosage}µg/mL`, hydration: `${hydration}%`
            }
          },
        }),
        minDisplay,
      ]);
      if (error) throw error;
      sessionStorage.setItem("microviax_result", JSON.stringify({
        ...data,
        meta: { microbeId: microbe.id, strainId: strain.id, assay, drugName: drugName || "Candidate", smiles: smiles.trim() },
      }));
      navigate("/results");
    } catch (e: any) { toast.error(e.message ?? "Prediction failed"); } finally { setLoading(false); }
  }

  // Full-page MD simulation while prediction is running
  if (loading && microbe) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Nav />
        <div className="flex-1 container py-10 flex flex-col items-center">
          <div className="text-center mb-6">
            <div className="text-authority text-primary font-mono tracking-widest text-sm mb-1">RUNNING PREDICTION</div>
            <h2 className="font-display text-3xl">
              Simulating <em className="not-italic text-gradient">{drugName || "candidate"}</em> vs {microbe.name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              AI is analysing molecular descriptors, resistance genes, and target interactions…
            </p>
          </div>
          <div className="w-full max-w-4xl">
            <MDSimulationScene
              microbe={microbe}
              micValue={1}
              heavyAtoms={20}
              aromaticAtoms={6}
              drugName={drugName || "Candidate"}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <section className="container py-12">
        {/* Stepper */}
        <div className="flex items-center justify-center gap-2 mb-12 flex-wrap">
          {["Organism", "Strain & Assay", "Molecule", "Lab Environment", "Run"].map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === n;
            const done = step > n;
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={`h-8 w-8 rounded-full grid place-items-center text-xs font-mono transition-all ${done ? "bg-success text-success-foreground" : active ? "bg-gradient-primary text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground"}`}>{done ? <Check className="h-4 w-4" /> : n}</div>
                <span className={`text-authority ${active ? "font-medium" : "text-muted-foreground"}`}>{label}</span>
                {n < 5 && <div className="h-px w-8 bg-border mx-2" />}
              </div>
            );
          })}
        </div>

        {/* Step 1 — Microbe */}
        {step === 1 && (
          <div className="animate-fade-in max-w-5xl mx-auto">
            <h1 className="font-display text-5xl text-center mb-10">Select target pathogen</h1>
            <div className="grid md:grid-cols-3 gap-6">
              {MICROBES.map((m) => (
                <button key={m.id} onClick={() => { setMicrobe(m); setStrain(null); setStep(2); }} className={`group text-left bg-card border rounded-2xl overflow-hidden hover:shadow-elegant transition-all ${microbe?.id === m.id ? "ring-2 ring-primary" : ""}`}>
                  <div className="h-48 bg-gradient-card border-b relative"><Microbe3D microbe={m} className="absolute inset-0" interactive={false} /></div>
                  <div className="p-6">
                    <div className="font-display text-2xl mb-1">{m.name}</div>
                    <div className="text-xs text-muted-foreground font-mono uppercase tracking-tight">{m.gram} · {m.morphology}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2 — Strain + Assay */}
        {step === 2 && microbe && (
          <div className="animate-fade-in grid lg:grid-cols-[1fr_1.5fr] gap-12 max-w-6xl mx-auto">
            <div className="space-y-6">
              <div className="bg-card border rounded-2xl overflow-hidden shadow-sm">
                <div className="h-64 bg-gradient-card border-b relative"><Microbe3D microbe={microbe} className="absolute inset-0" /></div>
                <div className="p-6">
                  <div className="font-display text-2xl">{microbe.name}</div>
                  <div className="text-xs italic text-muted-foreground mb-4">{microbe.scientific}</div>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => setStep(1)}>Change Organism</Button>
                </div>
              </div>
            </div>
            <div className="space-y-8">
              <div>
                <Label className="text-authority text-primary mb-4 block">1. Select Strain Variant</Label>
                <div className="grid gap-3">
                  {microbe.strains.map((s) => (
                    <button key={s.id} onClick={() => setStrain(s)} className={`w-full text-left p-4 rounded-xl border transition-all ${strain?.id === s.id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-card hover:bg-secondary/40"}`}>
                      <div className="font-bold text-sm">{s.name}</div>
                      <div className="text-xs text-muted-foreground mt-1">{s.notes}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-authority text-primary mb-4 block">2. Select Prediction Assay</Label>
                <div className="grid grid-cols-2 gap-3">
                  {ASSAYS.map(a => (
                    <button key={a.id} onClick={() => setAssay(a.id)} className={`text-left p-4 rounded-xl border transition-all ${assay === a.id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-card hover:bg-secondary/40"}`}>
                      <div className="font-bold text-xs">{a.name}</div>
                      <div className="text-[10px] text-muted-foreground mt-1 leading-tight">{a.description}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end"><Button onClick={() => setStep(3)} disabled={!strain} size="lg" className="bg-gradient-primary">Define Molecule <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
            </div>
          </div>
        )}

        {/* Step 3 — Molecule */}
        {step === 3 && (
          <div className="animate-fade-in max-w-4xl mx-auto">
            <h2 className="font-display text-4xl text-center mb-10">Molecule definition</h2>
            <div className="bg-card border rounded-2xl overflow-hidden shadow-md">
               <div className="bg-secondary/30 p-1 border-b flex">
                {["manual", "pubchem", "upload"].map((m) => (
                  <button key={m} onClick={() => setInputMode(m as any)} className={`flex-1 h-12 text-authority capitalize transition-all ${inputMode === m ? "bg-white shadow-sm border rounded-lg" : "opacity-60"}`}>{m === 'manual' ? 'Manual' : m === 'pubchem' ? 'PubChem' : 'SDF File'}</button>
                ))}
              </div>
              <div className="p-8">
                {inputMode === "manual" && (
                  <div className="space-y-6 animate-fade-in">
                    <div className="space-y-2">
                      <Label className="text-authority text-muted-foreground">SMILES String</Label>
                      <Textarea 
                        className="font-mono text-sm" 
                        placeholder="e.g. OC(=O)c1cn(C2CC2)c2cc(N3CCNCC3)c(F)cc2c1=O" 
                        value={smiles} 
                        onChange={e => setSmiles(e.target.value)} 
                        rows={6} 
                      />
                    </div>
                  </div>
                )}
                {inputMode === "pubchem" && (
                  <div className="max-w-md mx-auto py-10 animate-fade-in text-center">
                    <Database className="h-10 w-10 text-primary/40 mx-auto mb-4" />
                    <Label className="text-authority block mb-4">Enter PubChem CID</Label>
                    <form onSubmit={handlePubChemSearch} className="flex gap-2">
                      <Input placeholder="e.g. 23663959" value={cidInput} onChange={e => setCidInput(e.target.value)} autoFocus />
                      <Button type="submit" disabled={fetchingPubChem || !cidInput.trim()}>{fetchingPubChem ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</Button>
                    </form>
                  </div>
                )}
                {inputMode === "upload" && (
                  <div className="py-16 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center animate-fade-in bg-secondary/10">
                    <FileUp className="h-12 w-12 text-primary/40 mb-4" /><h3 className="font-display text-xl">Upload Structure</h3>
                    <p className="text-xs text-muted-foreground mb-6">Support for .SDF files only</p>
                    <Input type="file" accept=".sdf" className="hidden" id="sdf-input" onChange={handleSdfUpload} />
                    <Button asChild variant="outline" size="lg"><label htmlFor="sdf-input" className="cursor-pointer">Browse Files</label></Button>
                  </div>
                )}
                <div className="mt-10 flex justify-between border-t pt-8"><Button variant="ghost" onClick={() => setStep(2)}>← Back</Button><Button onClick={() => setStep(4)} disabled={!smiles.trim()} className="bg-gradient-primary px-8">Next: Lab Setup <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4 — Environment */}
        {step === 4 && (
          <div className="animate-fade-in max-w-5xl mx-auto">
            <h2 className="font-display text-4xl text-center mb-10">Laboratory & Simulation Parameters</h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-card border rounded-2xl p-8 space-y-10 shadow-sm">
                <div className="space-y-6">
                  <h3 className="text-authority text-primary flex items-center gap-2"><Thermometer className="h-4 w-4" /> Thermodynamic States</h3>
                  <div>
                    <div className="flex justify-between mb-4"><Label className="text-xs font-mono uppercase">Incubation Temperature</Label><span className="font-mono text-primary font-bold">{temp}°C</span></div>
                    <input type="range" min="4" max="45" value={temp} onChange={e => setTemp(parseInt(e.target.value))} className="w-full h-2 rounded-lg bg-secondary appearance-none accent-primary" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-4"><Label className="text-xs font-mono uppercase">System pH</Label><span className="font-mono text-primary font-bold">{ph.toFixed(1)}</span></div>
                    <input type="range" min="4.0" max="9.0" step="0.1" value={ph} onChange={e => setPh(parseFloat(e.target.value))} className="w-full h-2 rounded-lg bg-secondary appearance-none accent-primary" />
                  </div>
                </div>
                <div className="space-y-6 pt-6 border-t">
                  <h3 className="text-authority text-primary flex items-center gap-2"><Waves className="h-4 w-4" /> Solvent & Ionic Conditions</h3>
                  <div>
                    <div className="flex justify-between mb-4"><Label className="text-xs font-mono uppercase">Ion Concentration (NaCl)</Label><span className="font-mono text-primary font-bold">{salinity} M</span></div>
                    <input type="range" min="0.01" max="0.5" step="0.01" value={salinity} onChange={e => setSalinity(parseFloat(e.target.value))} className="w-full h-2 rounded-lg bg-secondary appearance-none accent-primary" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-4"><Label className="text-xs font-mono uppercase">Solvent Hydration</Label><span className="font-mono text-primary font-bold">{hydration}%</span></div>
                    <input type="range" min="50" max="100" step="1" value={hydration} onChange={e => setHydration(parseInt(e.target.value))} className="w-full h-2 rounded-lg bg-secondary appearance-none accent-primary" />
                  </div>
                </div>
              </div>

              <div className="bg-card border rounded-2xl p-8 space-y-8 shadow-sm">
                <div className="space-y-6">
                  <h3 className="text-authority text-primary flex items-center gap-2"><FlaskConical className="h-4 w-4" /> Chemical Dosage</h3>
                  <div>
                    <div className="flex justify-between mb-4"><Label className="text-xs font-mono uppercase">Initial Drug Concentration</Label><span className="font-mono text-primary font-bold">{dosage} µg/mL</span></div>
                    <input type="range" min="1" max="256" step="1" value={dosage} onChange={e => setDosage(parseInt(e.target.value))} className="w-full h-2 rounded-lg bg-secondary appearance-none accent-primary" />
                  </div>
                </div>
                <div className="space-y-4 pt-6 border-t">
                   <Label className="text-authority text-primary mb-3 block">Culture Media</Label>
                   <div className="grid grid-cols-1 gap-2">
                    {["Mueller-Hinton Broth", "Cation-adjusted MHB", "LB Broth"].map(m => (
                      <button key={m} onClick={() => setMedia(m)} className={`text-left p-3 rounded-xl border text-xs transition-all ${media === m ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-secondary/50"}`}>{m}</button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <Label className="text-authority text-primary mb-3 block">Atmosphere</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {["Aerobic", "Anaerobic", "Microaerophilic", "5% CO2"].map(a => (
                      <button key={a} onClick={() => setAtmosphere(a)} className={`p-3 rounded-xl border text-xs transition-all ${atmosphere === a ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "hover:bg-secondary/50"}`}>{a}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-10 flex justify-between"><Button variant="ghost" onClick={() => setStep(3)}>← Molecule</Button><Button onClick={() => setStep(5)} className="bg-gradient-primary px-10 h-12">Review Setup <ArrowRight className="ml-2 h-4 w-4" /></Button></div>
          </div>
        )}

        {/* Step 5 — Final Execution */}
        {step === 5 && microbe && strain && (
          <div className="animate-fade-in max-w-2xl mx-auto text-center">
             <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-8 border border-primary/20 shadow-glow"><FlaskConical className="h-10 w-10 text-primary" /></div>
            <h2 className="font-display text-5xl mb-4 text-gradient">Simulate Digital Twin</h2>
            <p className="text-muted-foreground mb-10">Confirming experimental parameters for {organismName(microbe.name)}.</p>
            
            <div className="bg-card border rounded-3xl p-8 text-left grid grid-cols-2 gap-8 mb-10 shadow-lg">
              <SummaryItem label="Target Entity" value={microbe.name} sub={strain.name} />
              <SummaryItem label="Molecular Agent" value={drugName || "Candidate Structure"} sub={smiles.substring(0, 12) + "..."} />
              <SummaryItem label="Thermodynamics" value={`${temp}°C`} sub={`pH ${ph.toFixed(1)}`} />
              <SummaryItem label="System State" value={`${salinity}M NaCl`} sub={`${atmosphere}, ${hydration}% hyd.`} />
            </div>

            <Button onClick={runPrediction} size="lg" className="w-full bg-gradient-primary h-16 text-xl shadow-elegant rounded-2xl" disabled={loading}>{loading ? <><Loader2 className="mr-3 h-6 w-6 animate-spin" /> Initializing Physics Engine…</> : "Launch Whole-Microbe Simulation"}</Button>
            <Button variant="ghost" className="mt-6 text-authority" onClick={() => setStep(4)}>Modify Parameters</Button>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}

function SummaryItem({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="text-authority text-[10px] text-muted-foreground mb-1.5">{label}</div>
      <div className="font-bold text-base truncate">{value}</div>
      {sub && <div className="text-[10px] font-mono text-primary/70 mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

function organismName(name: string) {
  return <span className="italic">{name}</span>;
}
