// Predicts MIC, MBC, mechanism for a drug (SMILES) against a microbe/strain.
// Integrates NVIDIA Boltz-1 NIM for 3D structural complex prediction.
// Uses UniProt REST API for real genomic/resistance context and protein sequences.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// --- UniProt Genomic Integration ---

// Extract "Escherichia coli" from "E. coli (Escherichia coli)"
function extractScientificName(organism: string): string {
  const match = organism.match(/\(([^)]+)\)/);
  return match ? match[1] : organism;
}

// Maps predicted target protein names to UniProt gene query terms
const PROTEIN_TO_GENE: Record<string, string> = {
  "DNA Gyrase": "gyrA OR gyrB",
  "Penicillin-binding protein": "pbp2 OR mrcB OR ftsI OR pbpB",
  "Dihydrofolate reductase": "folA OR dfr",
  "Topoisomerase IV": "parC OR parE",
  "RNA Polymerase": "rpoB OR rpoC",
  "Ergosterol biosynthesis": "erg11 OR cyp51",
  "Cell wall synthesis": "fks1 OR fks2",
};

// Fetches known antibiotic-resistance proteins for an organism from UniProt (reviewed Swiss-Prot entries only).
// Used to ground the Gemini prediction in real resistance biology.
async function fetchResistanceContext(scientificName: string): Promise<string> {
  try {
    const query = `(organism_name:"${scientificName}") AND (keyword:KW-0046) AND (reviewed:true)`;
    const url = `https://rest.uniprot.org/uniprotkb/search?query=${encodeURIComponent(query)}&fields=accession,gene_names,protein_name&format=json&size=10`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) return "";
    const data = await resp.json();
    const entries: unknown[] = data.results ?? [];
    if (!entries.length) return "";
    const lines = (entries as any[]).map((e) => {
      const gene = e.genes?.[0]?.geneName?.value ?? "unknown";
      const name =
        e.proteinDescription?.recommendedName?.fullName?.value ??
        e.proteinDescription?.submissionNames?.[0]?.fullName?.value ??
        "unknown protein";
      return `  - ${gene}: ${name} [${e.primaryAccession}]`;
    });
    return `\nReal antibiotic-resistance proteins for ${scientificName} (UniProt/Swiss-Prot):\n${lines.join("\n")}`;
  } catch {
    return "";
  }
}

// Fetches the canonical protein sequence from UniProt for the predicted target.
// Returns { sequence, uniprotId } or null if not found / timed out.
async function fetchProteinSequence(
  scientificName: string,
  targetProtein: string
): Promise<{ sequence: string; uniprotId: string } | null> {
  try {
    // gene_exact: ensures we match canonical gene names, not arbitrary text fields
    const genes = (PROTEIN_TO_GENE[targetProtein] ?? targetProtein).split(" OR ").map(g => `(gene_exact:${g.trim()})`).join(" OR ");
    const query = `(organism_name:"${scientificName}") AND (${genes}) AND (reviewed:true)`;
    const url = `https://rest.uniprot.org/uniprotkb/search?query=${encodeURIComponent(query)}&fields=accession,sequence,gene_names&format=json&size=1`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!resp.ok) return null;
    const data = await resp.json();
    const entry = data.results?.[0];
    const sequence: string | undefined = entry?.sequence?.value;
    if (!sequence) return null;
    return { sequence, uniprotId: entry.primaryAccession };
  } catch {
    return null;
  }
}

// ---------- Lightweight SMILES descriptor calculator ----------
const ATOMIC_WEIGHTS: Record<string, number> = {
  H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998,
  P: 30.974, S: 32.06, Cl: 35.45, Br: 79.904, I: 126.904,
};

const LOGP_CONTRIB: Record<string, number> = {
  C: 0.20, N: -0.35, O: -0.40, F: 0.40, S: 0.30,
  Cl: 0.60, Br: 0.85, I: 1.10, P: 0.10, H: 0.10,
};

function tokenizeAtoms(smiles: string): string[] {
  const stripped = smiles.replace(/\[([^\]]+)\]/g, (_, inner: string) => {
    const m = inner.match(/^[0-9]*([A-Z][a-z]?)/);
    return m ? m[1] : "";
  });
  const tokens: string[] = [];
  const re = /Cl|Br|[BCNOFPSIbcnofpsi]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped)) !== null) {
    const t = m[0];
    tokens.push(t.length === 2 ? t : t.toUpperCase());
  }
  return tokens;
}

function computeDescriptors(smiles: string) {
  const s = smiles.trim();
  const atoms = tokenizeAtoms(s);
  const heavyAtoms = atoms.length;
  const counts: Record<string, number> = {};
  for (const a of atoms) counts[a] = (counts[a] ?? 0) + 1;

  const valenceDefault: Record<string, number> = { C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1 };
  let implicitH = 0;
  for (const [a, n] of Object.entries(counts)) {
    const v = valenceDefault[a] ?? 1;
    implicitH += Math.max(0, (v - 1.8)) * n;
  }
  implicitH = Math.round(implicitH);

  let mw = 0;
  for (const [a, n] of Object.entries(counts)) mw += (ATOMIC_WEIGHTS[a] ?? 12) * n;
  mw += implicitH * ATOMIC_WEIGHTS.H;

  let logP = 0;
  for (const [a, n] of Object.entries(counts)) logP += (LOGP_CONTRIB[a] ?? 0) * n;
  logP += implicitH * LOGP_CONTRIB.H;

  const hbd = Math.max(0, Math.round((counts.O ?? 0) * 0.4 + (counts.N ?? 0) * 0.5));
  const hba = (counts.O ?? 0) + (counts.N ?? 0);
  const tpsa = 20 * (counts.N ?? 0) + 23 * (counts.O ?? 0);

  const ringClosures = (s.match(/[0-9]/g) ?? []).length / 2;
  const singleBonds = Math.max(0, heavyAtoms - 1 - ringClosures);
  const rotatableBonds = Math.max(0, Math.round(singleBonds * 0.35));
  const aromaticAtoms = (s.match(/[bcnofps]/g) ?? []).length;

  let lipinskiViolations = 0;
  if (mw > 500) lipinskiViolations++;
  if (logP > 5) lipinskiViolations++;
  if (hbd > 5) lipinskiViolations++;
  if (hba > 10) lipinskiViolations++;

  return {
    molecularWeight: Math.round(mw * 100) / 100,
    logP: Math.round(logP * 100) / 100,
    hBondDonors: hbd,
    hBondAcceptors: hba,
    tpsa: Math.round(tpsa * 10) / 10,
    rotatableBonds,
    heavyAtoms,
    aromaticAtoms,
    lipinskiViolations,
    formula: Object.entries(counts).sort().map(([a, n]) => (n > 1 ? `${a}${n}` : a)).join("") + (implicitH > 0 ? `H${implicitH}` : ""),
  };
}

// ---------- Edge function ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json();
    const { smiles, drugName, organism, strain, assay } = body ?? {};

    if (!smiles || typeof smiles !== "string" || smiles.length < 2) {
      return new Response(JSON.stringify({ error: "Invalid SMILES string" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const descriptors = computeDescriptors(smiles);
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const NVIDIA_API_KEY = Deno.env.get("NVIDIA_API_KEY");

    // 1. Fetch real resistance gene context from UniProt before prompting Gemini
    const scientificName = extractScientificName(organism);
    const resistanceContext = await fetchResistanceContext(scientificName);

    // 2. Predict Activity via Gemini (Lovable Gateway) — enriched with real genomic data
    const systemPrompt = `You are an expert computational microbiologist and medicinal chemist.
Predict antimicrobial activity and structural target for candidate drug molecules.
Return a structured prediction with target_protein (choosing from: DNA Gyrase, Penicillin-binding protein, Dihydrofolate reductase, Topoisomerase IV, RNA Polymerase, Ergosterol biosynthesis, Cell wall synthesis if applicable).
${resistanceContext}`;

    const userPrompt = `Predict activity for ${drugName} (${smiles}) against ${organism} — strain: ${strain}.
Molecular descriptors: MW=${descriptors.molecularWeight}, LogP=${descriptors.logP}, HBD=${descriptors.hBondDonors}, HBA=${descriptors.hBondAcceptors}, TPSA=${descriptors.tpsa}, RotBonds=${descriptors.rotatableBonds}, LipinskiViolations=${descriptors.lipinskiViolations}.
Use the resistance protein list above to inform your resistance_risk assessment and target selection.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        tools: [{
          type: "function",
          function: {
            name: "report_prediction",
            parameters: {
              type: "object",
              properties: {
                mic_ug_per_ml: { type: "number" },
                mic_lower_ci: { type: "number" },
                mic_upper_ci: { type: "number" },
                mbc_ug_per_ml: { type: "number" },
                activity_class: { type: "string" },
                confidence: { type: "number" },
                mechanism: { type: "string" },
                target_protein: { type: "string" },
                resistance_risk: { type: "string" },
                membrane_permeability: { type: "string" },
                rationale: { type: "string" },
                kill_curve: { type: "array", items: { type: "number" } },
                control_curve: { type: "array", items: { type: "number" } },
                similar_drugs: { type: "array", items: { type: "string" } }
              },
              required: ["mic_ug_per_ml", "target_protein", "mechanism", "rationale", "kill_curve", "control_curve", "similar_drugs"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "report_prediction" } },
      }),
    });

    const aiData = await aiResp.json();
    const prediction = JSON.parse(aiData?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments || "{}");

    // 3. Fetch real protein sequence from UniProt for the predicted target
    let uniprotHit: { sequence: string; uniprotId: string } | null = null;
    if (prediction.target_protein) {
      uniprotHit = await fetchProteinSequence(scientificName, prediction.target_protein);
      if (uniprotHit) {
        console.log(`UniProt sequence fetched: ${uniprotHit.uniprotId} for ${prediction.target_protein} in ${scientificName}`);
      }
    }

    // 4. Predict 3D Structure via NVIDIA Boltz-1 using the real UniProt sequence
    let structuralData = null;
    if (NVIDIA_API_KEY && uniprotHit?.sequence) {
      try {
        const boltzResp = await fetch("https://health.api.nvidia.com/v1/biology/mit/boltz-1", {
          method: "POST",
          headers: { Authorization: `Bearer ${NVIDIA_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            sequences: [{ type: "protein", value: uniprotHit.sequence }],
            ligands: [{ type: "smiles", value: smiles }],
          }),
        });
        if (boltzResp.ok) {
          structuralData = await boltzResp.json();
        }
      } catch (e) {
        console.error("NVIDIA Boltz error", e);
      }
    }

    return new Response(JSON.stringify({
      descriptors,
      prediction,
      structuralData,
      genomicContext: {
        scientificName,
        resistanceProteinsFound: resistanceContext ? true : false,
        targetProteinUniprotId: uniprotHit?.uniprotId ?? null,
        targetSequenceSource: uniprotHit ? "UniProt/Swiss-Prot" : "unavailable",
      },
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
