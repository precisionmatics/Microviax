import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Microbe3D } from "@/components/Microbe3D";
import { MICROBES, type Microbe } from "@/lib/microbes";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Microscope, X, Loader2, Database, ExternalLink, Activity, Beaker } from "lucide-react";
import { useState, useEffect } from "react";
import { ProteinViewer } from "@/components/ProteinViewer";

const threatColor: Record<string, string> = {
  low: "bg-success/10 text-success border-success/20",
  moderate: "bg-warning/10 text-warning border-warning/20",
  high: "bg-warning/15 text-warning border-warning/30",
  critical: "bg-destructive/10 text-destructive border-destructive/20",
};

interface PDBEntry {
  identifier: string;
  title: string;
  method: string;
  resolution?: number;
}

interface ActivityData {
  moleculeName: string;
  chemblId: string;
  type: string;
  value: string;
  unit: string;
}

export default function Library() {
  const [selectedMicrobe, setSelectedMicrobe] = useState<Microbe | null>(null);
  const [proteins, setProteins] = useState<PDBEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewingPdb, setViewingPdb] = useState<string | null>(null);
  
  // ChEMBL Activity State
  const [fetchingActivities, setFetchingActivities] = useState<string | null>(null);
  const [activityDataset, setActivityData] = useState<ActivityData[]>([]);

  // Fetch real PDB entries for the scientific name
  useEffect(() => {
    if (!selectedMicrobe) {
      setProteins([]);
      return;
    }

    async function fetchProteins() {
      setLoading(true);
      try {
        const query = {
          query: {
            type: "terminal",
            service: "text",
            parameters: {
              attribute: "rcsb_entity_source_organism.taxonomy_lineage.name",
              operator: "contains_words",
              value: selectedMicrobe!.scientific
            }
          },
          return_type: "entry",
          request_options: { 
            paginate: { start: 0, rows: 12 },
            results_content_type: ["experimental"],
            sort: [{ sort_by: "score", direction: "desc" }]
          }
        };

        const resp = await fetch(`https://search.rcsb.org/rcsbsearch/v2/query?json=${encodeURIComponent(JSON.stringify(query))}`);
        const data = await resp.json();
        
        if (data.result_set) {
          const ids = data.result_set.map((r: any) => r.identifier);
          const summaries = await Promise.all(ids.map(async (id: string) => {
            const r = await fetch(`https://data.rcsb.org/rest/v1/core/entry/${id}`);
            const d = await r.json();
            return {
              identifier: id,
              title: d.struct.title,
              method: d.exptl[0].method,
              resolution: d.rcsb_entry_info.resolution_combined?.[0]
            };
          }));
          setProteins(summaries);
        }
      } catch (e) {
        console.error("PDB Fetch Error", e);
      } finally {
        setLoading(false);
      }
    }

    fetchProteins();
  }, [selectedMicrobe]);

  // --- FAST ChEMBL ACTIVITY FETCH ---
  async function fetchTargetActivities(pdbTitle: string) {
    if (!selectedMicrobe) return;
    setFetchingActivities(pdbTitle);
    setActivityData([]);
    
    try {
      console.log(`Searching ChEMBL for: ${pdbTitle} in ${selectedMicrobe.scientific}`);
      
      // 1. Search for a matching target in ChEMBL
      // We'll try a broader search for better results
      const keywords = pdbTitle.split(' ').slice(0, 2).join(' ');
      const targetUrl = `https://www.ebi.ac.uk/chembl/api/data/target?organism__icontains=${encodeURIComponent(selectedMicrobe.scientific)}&pref_name__icontains=${encodeURIComponent(keywords)}&format=json&limit=1`;
      
      const tResp = await fetch(targetUrl);
      const tData = await tResp.json();
      const target = tData.targets?.[0];

      let activitiesUrl = "";
      if (target) {
        console.log(`Found target: ${target.target_chembl_id}`);
        activitiesUrl = `https://www.ebi.ac.uk/chembl/api/data/activity?target_chembl_id=${target.target_chembl_id}&standard_type=MIC&format=json&limit=10`;
      } else {
        console.log("No specific target found, falling back to organism general MIC data");
        activitiesUrl = `https://www.ebi.ac.uk/chembl/api/data/activity?target_organism__icontains=${encodeURIComponent(selectedMicrobe.scientific)}&standard_type=MIC&format=json&limit=10`;
      }

      const aResp = await fetch(activitiesUrl);
      const aData = await aResp.json();
      
      if (aData.activities && aData.activities.length > 0) {
        processActivities(aData.activities);
      } else {
        // Final fallback: try any activity type if MIC is empty
        const fallbackUrl = `https://www.ebi.ac.uk/chembl/api/data/activity?target_organism__icontains=${encodeURIComponent(selectedMicrobe.scientific)}&format=json&limit=10`;
        const fResp = await fetch(fallbackUrl);
        const fData = await fResp.json();
        processActivities(fData.activities);
      }
    } catch (e) {
      console.error("ChEMBL Error", e);
      toast.error("Could not retrieve ChEMBL data");
    } finally {
      setFetchingActivities(null);
    }
  }

  function processActivities(activities: any[]) {
    if (!activities) return;
    const formatted = activities.map(a => ({
      moleculeName: a.molecule_pref_name || "Unstructured Lead",
      chemblId: a.molecule_chembl_id,
      type: a.standard_type,
      value: parseFloat(a.standard_value).toPrecision(3),
      unit: a.standard_units
    }));
    setActivityData(formatted);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <section className="container py-16">
        <div className="max-w-3xl">
          <div className="text-authority text-primary">Microbe library</div>
          <h1 className="mt-3 text-5xl md:text-6xl font-display">
            Six pathogens. <em className="text-gradient not-italic">Dozens of proteins.</em>
          </h1>
          <p className="mt-4 text-muted-foreground text-lg text-justify">
            Explore the structural biology of Microviax. Each organism is linked to real-world 3D data from the Protein Data Bank (PDB) and reported bioactivity from ChEMBL. 
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MICROBES.map((m) => (
            <div key={m.id} className="group bg-card border rounded-2xl overflow-hidden hover:shadow-elegant hover:-translate-y-1 transition-all">
              <div className="h-56 relative bg-gradient-card border-b">
                <Microbe3D microbe={m} className="absolute inset-0" interactive={false} />
                <Badge className={`absolute top-3 right-3 ${threatColor[m.threat]} text-authority`}>
                  {m.threat}
                </Badge>
              </div>
              <div className="p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display text-2xl">{m.name}</div>
                  <div className="text-authority text-muted-foreground">
                    {m.gram} · {m.morphology}
                  </div>
                </div>
                <div className="text-xs italic text-muted-foreground">{m.scientific}</div>
                <p className="mt-3 text-sm text-muted-foreground text-justify h-16 line-clamp-3">{m.about}</p>

                <div className="mt-5 pt-4 border-t flex items-center justify-between gap-2">
                  <Button onClick={() => setSelectedMicrobe(m)} size="sm" variant="outline" className="flex-1">Explore Proteins</Button>
                  <Button asChild size="sm" variant="ghost" className="text-primary hover:text-primary">
                    <Link to={`/predict?microbe=${m.id}`}>Predict <ArrowRight className="ml-1 h-3 w-3" /></Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Protein Explorer Sidebar */}
      {selectedMicrobe && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => { setSelectedMicrobe(null); setViewingPdb(null); setActivityData([]); }} />
          <div className="relative w-full max-w-2xl bg-card border-l h-full shadow-2xl animate-in slide-in-from-right duration-300 flex flex-col">
            <div className="p-6 border-b flex items-center justify-between bg-secondary/30">
              <div>
                <h2 className="font-display text-3xl">{selectedMicrobe.name} Protein Explorer</h2>
                <div className="text-authority text-muted-foreground">{selectedMicrobe.scientific}</div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setSelectedMicrobe(null)}><X className="h-5 w-5" /></Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                  <div className="text-authority">Querying RCSB PDB...</div>
                </div>
              ) : (
                <div className="grid gap-4">
                  {proteins.map((p) => (
                    <div key={p.identifier} className="bg-secondary/20 border rounded-xl overflow-hidden">
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="font-mono text-xs">{p.identifier}</Badge>
                              <span className="text-[10px] text-muted-foreground font-mono">{p.method}</span>
                            </div>
                            <h3 className="font-medium text-sm leading-snug">{p.title}</h3>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button 
                              size="sm" variant={viewingPdb === p.identifier ? "default" : "secondary"}
                              onClick={() => setViewingPdb(viewingPdb === p.identifier ? null : p.identifier)}
                            >
                              {viewingPdb === p.identifier ? "Close 3D" : "View 3D"}
                            </Button>
                            <Button 
                              size="sm" variant="outline" className="h-8 text-[10px] font-mono uppercase tracking-tight"
                              onClick={() => fetchTargetActivities(p.title)}
                              disabled={fetchingActivities === p.title}
                            >
                              {fetchingActivities === p.title ? <Loader2 className="h-3 w-3 animate-spin" /> : <Activity className="h-3 w-3 mr-1" />}
                              Bioactivity
                            </Button>
                          </div>
                        </div>
                        
                        {viewingPdb === p.identifier && (
                          <div className="mt-4 animate-fade-in border-t pt-4">
                            <ProteinViewer targetName={p.identifier} />
                          </div>
                        )}

                        {/* Activities Dataset Display */}
                        {fetchingActivities === p.title || (fetchingActivities === null && activityDataset.length > 0 && proteins.find(pr => pr.title === p.title)) ? (
                           fetchingActivities === p.title ? null : (
                            <div className="mt-4 animate-fade-in bg-white/50 rounded-lg p-3 border">
                               <div className="flex items-center gap-2 text-primary mb-3">
                                 <Database className="h-3.5 w-3.5" />
                                 <span className="text-authority text-[10px]">ChEMBL Reported Leads</span>
                               </div>
                               <div className="space-y-1.5">
                                 {activityDataset.length > 0 ? activityDataset.map((act, idx) => (
                                   <div key={idx} className="flex items-center justify-between text-[11px] border-b border-black/5 pb-1 last:border-0">
                                      <div className="flex items-center gap-1.5">
                                        <Beaker className="h-2.5 w-2.5 text-muted-foreground" />
                                        <span className="font-medium truncate max-w-[120px]">{act.moleculeName}</span>
                                      </div>
                                      <div className="font-mono text-primary font-bold">
                                        {act.type}: {act.value} {act.unit}
                                      </div>
                                   </div>
                                 )) : <div className="text-[10px] text-muted-foreground italic">No reported MIC data found for this specific target keywords.</div>}
                               </div>
                               <Button onClick={() => setActivityData([])} variant="ghost" size="sm" className="w-full mt-2 h-6 text-[10px] uppercase">Clear</Button>
                            </div>
                           )
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
