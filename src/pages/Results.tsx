import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MICROBES } from "@/lib/microbes";
import { SimulationScene } from "@/components/SimulationScene";
import { ProteinViewer } from "@/components/ProteinViewer";
import { DescriptorRadar, PopulationDynamics } from "@/components/ResultCharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, Share2, Beaker, ShieldAlert, Target, Activity, FlaskConical, ExternalLink } from "lucide-react";
import { useChEMBLMIC } from "@/hooks/useChEMBLMIC";

interface Prediction {
  mic_ug_per_ml: number; mic_lower_ci: number; mic_upper_ci: number;
  mbc_ug_per_ml: number; activity_class: string; confidence: number;
  mechanism: string; target_protein: string;
  resistance_risk: string; membrane_permeability: string;
  rationale: string;
  kill_curve: number[]; control_curve: number[];
  similar_drugs: string[];
}
interface Descriptors {
  molecularWeight: number; logP: number; hBondDonors: number;
  hBondAcceptors: number; tpsa: number; rotatableBonds: number;
  heavyAtoms: number; aromaticAtoms: number; lipinskiViolations: number; formula: string;
}

const ACTIVITY_COLORS: Record<string, string> = {
  highly_active: "bg-success/15 text-success border-success/30",
  active: "bg-success/10 text-success border-success/20",
  moderate: "bg-warning/15 text-warning border-warning/30",
  weak: "bg-warning/10 text-warning border-warning/20",
  inactive: "bg-destructive/15 text-destructive border-destructive/30",
};
const RISK_COLORS: Record<string, string> = {
  low: "text-success", moderate: "text-warning", high: "text-destructive",
};

export default function Results() {
  const navigate = useNavigate();
  const [data, setData] = useState<{
    descriptors: Descriptors; prediction: Prediction; structuralData?: any;
    genomicContext?: {
      scientificName: string;
      resistanceProteinsFound: boolean;
      targetProteinUniprotId: string | null;
      targetSequenceSource: string;
    };
    meta: { microbeId: string; strainId: string; assay: string; drugName: string; smiles: string };
  } | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("microviax_result");
    if (!raw) { navigate("/predict"); return; }
    try { setData(JSON.parse(raw)); } catch { navigate("/predict"); }
  }, [navigate]);

  // Hooks must be called unconditionally — derive safe values when data is null
  const microbe = MICROBES.find(m => m.id === data?.meta?.microbeId);
  const { loading: chemblLoading, data: chemblData, notFound: chemblNotFound } =
    useChEMBLMIC(data?.meta?.drugName ?? "", microbe?.scientific ?? "");

  if (!data || !microbe) return null;

  const { descriptors: d, prediction: p, meta, structuralData, genomicContext } = data;
  const strain = microbe.strains.find(s => s.id === meta.strainId)!;

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <section className="container py-10 animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to="/predict" className="inline-flex items-center gap-1.5 text-authority text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3 w-3" /> Run another prediction
            </Link>
            <div className="flex items-center gap-3 mt-3">
              <h1 className="font-display text-4xl md:text-5xl">
                {meta.drugName} <span className="text-muted-foreground">vs.</span>{" "}
                <em className="text-gradient not-italic">{microbe.name} {strain.name}</em>
              </h1>
              {structuralData && (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-authority py-0.5">
                  NVIDIA NIM POWERED
                </Badge>
              )}
              {genomicContext?.resistanceProteinsFound && (
                <Badge className="bg-green-500/10 text-green-400 border-green-500/20 text-authority py-0.5">
                  UNIPROT GENOMICS
                </Badge>
              )}
            </div>
            <div className="mt-2 font-mono text-xs text-muted-foreground break-all max-w-2xl">
              SMILES: {meta.smiles}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm"><Share2 className="h-4 w-4 mr-2" /> Share</Button>
            <Button variant="outline" size="sm"><Download className="h-4 w-4 mr-2" /> Export PDF</Button>
          </div>
        </div>

        {/* Headline metrics */}
        <div className="mt-10 grid md:grid-cols-4 gap-4">
          <MetricCard
            label="Predicted MIC"
            value={`${p.mic_ug_per_ml}`}
            unit="µg/mL"
            sub={`95% CI ${p.mic_lower_ci}–${p.mic_upper_ci}`}
            highlight
          />
          <MetricCard
            label="Predicted MBC"
            value={`${p.mbc_ug_per_ml}`}
            unit="µg/mL"
            sub={`MBC/MIC = ${(p.mbc_ug_per_ml / Math.max(p.mic_ug_per_ml, 0.001)).toFixed(1)}`}
          />
          <MetricCard
            label="Activity class"
            value={p.activity_class.replace("_", " ")}
            sub={`Confidence ${(p.confidence * 100).toFixed(0)}%`}
            customBadge={ACTIVITY_COLORS[p.activity_class]}
          />
          <MetricCard
            label="Resistance risk"
            value={p.resistance_risk}
            sub={`Permeability: ${p.membrane_permeability}`}
            valueClass={RISK_COLORS[p.resistance_risk]}
          />
        </div>

        {/* Main grid */}
        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          {/* LEFT: simulation */}
          <div className="lg:col-span-2 space-y-6">
            <Card title="Live drug-microbe simulation"
                  subtitle="Particle simulation tuned to predicted activity. Drag to orbit, scroll to zoom.">
              <SimulationScene microbe={microbe} micValue={p.mic_ug_per_ml} />
            </Card>

            <Card title="Population dynamics (24h)"
                  subtitle={`Predicted log10 CFU/mL at 1× MIC vs untreated control (${microbe.name} ${strain.name})`}>
              <PopulationDynamics kill={p.kill_curve} control={p.control_curve} />
            </Card>

            <Card title="Predicted molecular target"
                  subtitle={`Most likely binding site for ${meta.drugName}`}>
              <ProteinViewer 
                targetName={p.target_protein} 
                structuralData={structuralData} 
                organismName={microbe.scientific}
              />
            </Card>
          </div>

          {/* RIGHT: descriptors + mechanism */}
          <div className="space-y-6">
            <Card title="Mechanism of action" subtitle="AI-inferred class & rationale">
              <div className="space-y-4">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">Mechanism</div>
                  <div className="mt-1 font-medium">{p.mechanism}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">Target</div>
                  <div className="mt-1 font-mono text-sm">{p.target_protein}</div>
                  {genomicContext?.targetProteinUniprotId && (
                    <a
                      href={`https://www.uniprot.org/uniprotkb/${genomicContext.targetProteinUniprotId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-green-400 hover:text-green-300 underline underline-offset-2"
                    >
                      UniProt: {genomicContext.targetProteinUniprotId} ↗
                    </a>
                  )}
                </div>
                <div className="pt-3 border-t">
                  <div className="text-authority text-muted-foreground">Rationale</div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-justify">{p.rationale}</p>
                </div>
              </div>
            </Card>

            {/* Literature Validation — ChEMBL */}
            <Card title="Literature validation" subtitle={`Real-world MIC data from ChEMBL bioactivity database`}>
              {chemblLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <div className="h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                  Querying ChEMBL bioactivity database…
                </div>
              ) : chemblNotFound || !chemblData ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">No literature MIC data found for <span className="font-medium text-foreground">{meta.drugName}</span> against <em>{microbe.scientific}</em> in ChEMBL.</p>
                  <p className="text-xs text-muted-foreground">This may be a novel compound — the AI prediction is the primary reference.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Source + ID */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="h-3.5 w-3.5 text-primary" />
                      <span className="text-sm font-medium">{chemblData.name}</span>
                    </div>
                    <a
                      href={`https://www.ebi.ac.uk/chembl/compound_report_card/${chemblData.chemblId}/`}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-primary hover:underline"
                    >
                      {chemblData.chemblId} <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Studies", value: chemblData.studyCount.toString() },
                      { label: "Median MIC", value: `${chemblData.median.toPrecision(3)} µg/mL` },
                      { label: "Range", value: `${chemblData.min.toPrecision(2)}–${chemblData.max.toPrecision(2)}` },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-secondary/40 rounded-lg p-2">
                        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">{label}</div>
                        <div className="mt-0.5 text-xs font-semibold font-mono">{value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Range bar: shows IQR + AI marker */}
                  {(() => {
                    const logMin = Math.log10(chemblData.min);
                    const logMax = Math.log10(chemblData.max);
                    const logRange = logMax - logMin || 1;
                    const pct = (v: number) => Math.min(100, Math.max(0, ((Math.log10(v) - logMin) / logRange) * 100));
                    const aiMIC = p.mic_ug_per_ml;
                    const inRange = aiMIC >= chemblData.min && aiMIC <= chemblData.max;
                    return (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">MIC distribution (log scale)</div>
                        <div className="relative h-6 rounded-full bg-secondary/40 overflow-visible mx-1">
                          {/* IQR band */}
                          <div className="absolute top-1 h-4 rounded-full bg-primary/20"
                            style={{ left: `${pct(chemblData.p25)}%`, width: `${pct(chemblData.p75) - pct(chemblData.p25)}%` }} />
                          {/* Median tick */}
                          <div className="absolute top-0.5 h-5 w-0.5 bg-primary/60 rounded"
                            style={{ left: `${pct(chemblData.median)}%` }} />
                          {/* AI predicted marker */}
                          <div
                            className={`absolute -top-1 w-3 h-8 flex flex-col items-center`}
                            style={{ left: `${pct(aiMIC)}%`, transform: "translateX(-50%)" }}
                          >
                            <div className={`w-2 h-2 rounded-full border-2 ${inRange ? "bg-success border-success" : "bg-warning border-warning"}`} />
                            <div className="w-px flex-1 bg-current opacity-40" />
                          </div>
                        </div>
                        <div className="flex justify-between text-[9px] font-mono text-muted-foreground px-1">
                          <span>{chemblData.min.toPrecision(2)}</span>
                          <span className={`text-[10px] font-semibold ${inRange ? "text-success" : "text-warning"}`}>
                            AI: {aiMIC} µg/mL {inRange ? "✓ within range" : "⚠ outside range"}
                          </span>
                          <span>{chemblData.max.toPrecision(2)}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </Card>

            <Card title="Drug-likeness profile" subtitle="Lipinski Ro5 axes (normalised)">
              <DescriptorRadar d={d} />
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <DescRow label="MW" value={`${d.molecularWeight} g/mol`} />
                <DescRow label="LogP" value={`${d.logP}`} />
                <DescRow label="HBD" value={`${d.hBondDonors}`} />
                <DescRow label="HBA" value={`${d.hBondAcceptors}`} />
                <DescRow label="TPSA" value={`${d.tpsa} Å²`} />
                <DescRow label="RotB" value={`${d.rotatableBonds}`} />
                <DescRow label="Heavy" value={`${d.heavyAtoms}`} />
                <DescRow label="Aromatic" value={`${d.aromaticAtoms}`} />
              </div>
              <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Lipinski violations</span>
                <Badge className={d.lipinskiViolations === 0 ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}>
                  {d.lipinskiViolations} / 4
                </Badge>
              </div>
            </Card>

            <Card title="Similar known drugs" subtitle="Structural / activity neighbours">
              <div className="space-y-2">
                {p.similar_drugs.map((dr, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-md bg-secondary/40 text-sm">
                    <span>{dr}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">REF</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border rounded-2xl p-6">
      <div className="mb-4">
        <div className="font-display text-xl">{title}</div>
        {subtitle && <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}

function MetricCard({
  label, value, unit, sub, highlight, valueClass, customBadge,
}: {
  label: string; value: string | number; unit?: string;
  sub?: string; highlight?: boolean; valueClass?: string; customBadge?: string;
}) {
  return (
    <div className={`rounded-2xl p-5 border ${highlight ? "bg-gradient-primary text-primary-foreground border-transparent shadow-elegant" : "bg-card"}`}>
      <div className="flex items-center justify-between">
        <div className={`text-authority ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {label}
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        {customBadge ? (
          <Badge className={`${customBadge} text-base px-2.5 py-1 capitalize font-medium`}>{value}</Badge>
        ) : (
          <>
            <div className={`font-display text-4xl capitalize ${valueClass ?? ""}`}>{value}</div>
            {unit && <div className={`text-xs font-mono ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{unit}</div>}
          </>
        )}
      </div>
      {sub && (
        <div className={`mt-2 text-xs font-mono ${highlight ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
          {sub}
        </div>
      )}
    </div>
  );
}

function DescRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-2 rounded bg-secondary/40">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
