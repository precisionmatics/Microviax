import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Microbe3D } from "@/components/Microbe3D";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Atom, Beaker, Cpu, FlaskConical, Microscope, Shield, Sparkles, Zap, ChevronLeft, Waves, Binary, Database } from "lucide-react";
import { MICROBES } from "@/lib/microbes";
import useEmblaCarousel from 'embla-carousel-react';
import { useCallback, useEffect, useState } from "react";

const Index = () => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: 'start' });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
  }, [emblaApi, onSelect]);

  const workflowSteps = [
    { n: "01", t: "Target Entity", d: "Select a pathogen and a specific clinical strain with known resistance markers from our curated library." },
    { n: "02", t: "Structure Input", d: "Define your molecule via SMILES string, PubChem CID retrieval, or direct .SDF structure file upload." },
    { n: "03", t: "System State", d: "Configure thermodynamic and ionic conditions: temperature, pH, salinity, and atmospheric solvent levels." },
    { n: "04", t: "Genomic Anchor", d: "The system queries UniProt/Swiss-Prot to retrieve real-world resistance contexts and target sequences for the pathogen." },
    { n: "05", t: "Digital Twin", d: "Execute the physics-engine simulation: periodic-box MD, NVIDIA Boltz-1 folding, and AI-inferred MIC/MBC profile." },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />

      {/* HERO */}
      <section className="relative overflow-hidden bg-hero">
        <div className="absolute inset-0 grid-bg pointer-events-none" />
        <div className="container relative pt-16 pb-24 md:pt-24 md:pb-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="animate-fade-in">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 backdrop-blur px-3 py-1">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-60 animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <span className="text-authority text-muted-foreground">v0.1 · Microbial Digital Twin Engine</span>
              </div>

              <h1 className="mt-6 text-5xl md:text-7xl leading-[1.05] font-display">
                Microbial <em className="text-gradient not-italic">Digital Twin</em>.
              </h1>

              <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed text-justify">
                Microviax is a physics-driven platform that models entire microorganisms — not just isolated proteins —
                anchoring generative AI in <span className="font-medium text-foreground">UniProt genomics</span> and 
                <span className="font-medium text-foreground">Molecular Dynamics</span> to predict antimicrobial efficacy with clinical precision.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-gradient-primary hover:opacity-90 shadow-elegant">
                  <Link to="/predict">
                    Start Prediction
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/library">Explore Pathogen Library</Link>
                </Button>
              </div>
            </div>

            {/* 3D microbe */}
            <div className="relative h-[480px] md:h-[560px] animate-fade-in-slow">
              <div className="absolute inset-0 rounded-3xl bg-gradient-primary/5 blur-3xl" />
              <Microbe3D microbe={MICROBES[0]} className="relative h-full w-full" />
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 glass rounded-full px-4 py-2 text-authority text-muted-foreground shadow-sm">
                drag · pinch · scroll to interact
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PILL ROW: trusted-by style */}
      <section className="border-y border-border/60 bg-card/40">
        <div className="container py-8 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-authority text-muted-foreground">
          <span>UniProt-Anchored</span>
          <span>·</span>
          <span>NVIDIA Boltz-1 NIM</span>
          <span>·</span>
          <span>Periodic-Box MD</span>
          <span>·</span>
          <span>ChEMBL Validated</span>
          <span>·</span>
          <span>WHO Priority Strains</span>
        </div>
      </section>

      {/* FEATURES */}
      <section className="container py-24">
        <div className="max-w-2xl">
          <div className="text-authority text-primary">The platform</div>
          <h2 className="mt-3 text-4xl md:text-5xl font-display">
            From SMILES to <em className="text-gradient not-italic">Bio-Physical Simulation</em>.
          </h2>
          <p className="mt-4 text-muted-foreground text-justify">
            Microviax replaces weeks of wet-lab screening with a unified pipeline: genomic retrieval, 
            structure-activity reasoning, and real-time Molecular Dynamics of drug-pathogen interaction.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <Feature
            icon={<Binary />}
            title="Genomic Grounding"
            text="Queries UniProt/Swiss-Prot to integrate real antibiotic-resistance protein data (NDM-1, MecA) into every prediction cycle."
          />
          <Feature
            icon={<Waves />}
            title="Molecular Dynamics"
            text="Simulates drug diffusion in a 16Å periodic box with Brownian water motion, ionic solvent states, and membrane docking kinetics."
          />
          <Feature
            icon={<FlaskConical />}
            title="Real-time Folding"
            text="Leverages NVIDIA Boltz-1 NIM to perform real-time biomolecular folding of the drug-target complex for structural validation."
          />
          <Feature
            icon={<Database />}
            title="PubChem Integration"
            text="Seamlessly retrieve structures via CID lookup or .SDF upload. Descriptors compute instantly via our deterministic edge engine."
          />
          <Feature
            icon={<Shield />}
            title="Clinical Validation"
            text="All AI-inferred MIC values are automatically cross-referenced against the ChEMBL-34 bioactivity database for literature alignment."
          />
          <Feature
            icon={<Cpu />}
            title="Edge Reasoning"
            text="Sub-second structural reasoning using Gemini 2.5 Flash, delivering calibrated MIC/MBC profiles with 95% confidence intervals."
          />
        </div>
      </section>

      {/* WORKFLOW SLIDER */}
      <section className="bg-secondary/40 border-y border-border/60">
        <div className="container py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <div className="text-authority text-primary">Workflow</div>
              <h2 className="mt-3 text-4xl md:text-5xl font-display">Genomics-driven Pipeline.</h2>
            </div>
            <div className="flex gap-2">
              <Button onClick={scrollPrev} variant="outline" size="icon" className="rounded-full">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button onClick={scrollNext} variant="outline" size="icon" className="rounded-full">
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-hidden cursor-grab active:cursor-grabbing" ref={emblaRef}>
            <div className="flex">
              {workflowSteps.map((s, i) => (
                <div key={i} className="flex-[0_0_100%] min-w-0 sm:flex-[0_0_50%] lg:flex-[0_0_31%] pl-6 first:pl-0">
                  <div className={`h-full relative bg-card border rounded-2xl p-8 shadow-sm transition-all duration-500 ${
                    selectedIndex === i ? "border-primary/50 shadow-lg ring-1 ring-primary/20 scale-[1.02]" : "border-border/60 opacity-80"
                  }`}>
                    <div className="text-authority text-primary">{s.n}</div>
                    <div className="mt-4 font-display text-2xl leading-tight">{s.t}</div>
                    <div className="mt-3 text-xs text-muted-foreground leading-relaxed text-justify">{s.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-10 flex justify-center gap-2">
            {workflowSteps.map((_, i) => (
              <button
                key={i}
                onClick={() => emblaApi?.scrollTo(i)}
                className={`h-1.5 transition-all duration-300 rounded-full ${
                  selectedIndex === i ? "w-8 bg-primary" : "w-2 bg-border"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-24">
        <div className="rounded-3xl bg-gradient-primary p-12 md:p-16 text-primary-foreground relative overflow-hidden shadow-elegant">
          <div className="absolute inset-0 grid-bg opacity-10" />
          <div className="relative max-w-2xl">
            <FlaskConical className="h-10 w-10 opacity-80" />
            <h2 className="mt-6 text-4xl md:text-5xl font-display">Launch your Digital Twin.</h2>
            <p className="mt-4 text-primary-foreground/80 text-lg">
              Unlock structural biology at scale. Model the next generation of antimicrobials with clinical-grade grounding.
            </p>
            <Button asChild size="lg" variant="secondary" className="mt-8 rounded-xl shadow-glow">
              <Link to="/predict">
                Launch Prediction Engine
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="group bg-card border rounded-xl p-6 hover:shadow-elegant hover:-translate-y-1 transition-all">
      <div className="h-10 w-10 rounded-lg bg-gradient-primary text-primary-foreground grid place-items-center mb-4 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <div className="font-display text-2xl">{title}</div>
      <div className="mt-2 text-sm text-muted-foreground leading-relaxed text-justify">{text}</div>
    </div>
  );
}

export default Index;
