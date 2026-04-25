import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Database, Cpu, Layers, GitBranch, BookOpen, FlaskConical, Waves, Microscope, Binary } from "lucide-react";

export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <section className="container py-16 max-w-4xl">
        <div className="text-authority text-primary">Methodology</div>
        <h1 className="mt-3 text-5xl md:text-6xl font-display">
          How Microviax <em className="text-gradient not-italic">actually</em> works.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground text-justify">
          A high-fidelity research pipeline that anchors generative AI reasoning in real-world genomic data and periodic-box molecular dynamics.
        </p>

        <div className="mt-14 space-y-12">
          <Stage
            icon={<Layers />}
            n="01"
            title="Cheminformatics Engine"
            body="User-submitted molecules are processed via a deterministic edge engine. We compute 14+ descriptors including Crippen LogP, Ertl TPSA, and Lipinski violations. Support for manual SMILES, PubChem CID retrieval, and .SDF file parsing ensures seamless data entry for diverse medicinal chemistry workflows."
          />
          <Stage
            icon={<Database />}
            n="02"
            title="Genomic Contextualization"
            body="Before inference, the system queries the UniProt/Swiss-Prot REST API to retrieve real antibiotic resistance proteins for the target organism. This grounds the AI in the specific biological reality of the pathogen's resistance markers (e.g., NDM-1, KPC, MecA) rather than relying on general training data."
          />
          <Stage
            icon={<Cpu />}
            n="03"
            title="Generative Reasoning"
            body="The enriched genomic context and molecular descriptors are sent to the Gemini 2.5 Flash model. Using a strict scientific tool-call schema, the model predicts calibrated MIC/MBC values, likely molecular targets, and an 8-point CFU kill curve grounded in ChEMBL-34 bioactivity distributions."
          />
          <Stage
            icon={<Waves />}
            n="04"
            title="Real-time MD Simulation"
            body="The interaction is visualised via a 16Å periodic-box Molecular Dynamics (MD) simulation. This includes Brownian motion of 200+ water molecules, ionic equilibration (Na+, Cl-, Mg2+), and drug diffusion kinetics. Cell membrane lysis is physically simulated based on the predicted antimicrobial threshold."
          />
          <Stage
            icon={<Binary />}
            n="05"
            title="Structural Complex Folding"
            body="Using the predicted target sequence from UniProt, the system triggers an NVIDIA Boltz-1 NIM request. This performs real-time biomolecular folding of the drug-target complex, providing a scientifically accurate 3D representation of the docking pose and binding pocket affinity."
          />
        </div>

        <div className="mt-16 rounded-2xl border bg-card p-8">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl">Datasets & validation</h2>
          </div>
          <ul className="text-sm text-muted-foreground space-y-2">
            <li>• <span className="font-mono text-foreground">ChEMBL-34</span> — Bioactivity grounding for &gt;2.4M compounds.</li>
            <li>• <span className="font-mono text-foreground">UniProt / Swiss-Prot</span> — Reviewed genomic & sequence context.</li>
            <li>• <span className="font-mono text-foreground">RCSB PDB</span> — Real-world structural data for 3D reconstruction.</li>
            <li>• <span className="font-mono text-foreground">PubChem PUG-REST</span> — High-fidelity chemical structure retrieval.</li>
            <li>• <span className="font-mono text-foreground">WHO Priority List</span> — Pathogen strain prioritisation.</li>
          </ul>
        </div>

        <div className="mt-8 rounded-2xl border bg-card p-8">
          <div className="flex items-center gap-3 mb-4">
            <GitBranch className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl">Technical architecture</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6 text-sm">
            <Tech label="Reasoning" value="Gemini 2.5 Flash" />
            <Tech label="Structural AI" value="NVIDIA Boltz-1 NIM" />
            <Tech label="Genomics" value="UniProt REST API" />
            <Tech label="Simulation" value="Three.js · R3F · MD Periodic Box" />
            <Tech label="Backend" value="Supabase Edge (Deno)" />
            <Tech label="Chemistry" value="PubChem PUG · In-house Descriptor Engine" />
          </div>
        </div>

        <div className="mt-12 rounded-2xl bg-gradient-primary p-8 text-primary-foreground shadow-elegant">
          <h2 className="font-display text-3xl">Social impact</h2>
          <p className="mt-3 text-primary-foreground/85 leading-relaxed text-justify">
            Antimicrobial resistance kills ~1.27M people every year and is projected to reach 10M by 2050.
            Wet-lab MIC screening is expensive and time-intensive. Microviax democratises drug discovery by providing 
            early-stage researchers and global-south labs with a free, high-fidelity triage tool — accelerating the search for 
            the next generation of life-saving antibiotics.
          </p>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function Stage({ icon, n, title, body }: { icon: React.ReactNode; n: string; title: string; body: string }) {
  return (
    <div className="flex gap-6">
      <div className="flex flex-col items-center">
        <div className="h-12 w-12 rounded-xl bg-gradient-primary text-primary-foreground grid place-items-center shadow-glow">
          {icon}
        </div>
        <div className="flex-1 w-px bg-border mt-3" />
      </div>
      <div className="flex-1 pb-4">
        <div className="text-authority text-primary">{n}</div>
        <div className="mt-1 font-display text-2xl">{title}</div>
        <p className="mt-2 text-muted-foreground leading-relaxed text-justify text-sm">{body}</p>
      </div>
    </div>
  );
}

function Tech({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-authority text-muted-foreground mb-1">{label}</div>
      <div className="font-mono text-sm font-semibold text-foreground">{value}</div>
    </div>
  );
}
