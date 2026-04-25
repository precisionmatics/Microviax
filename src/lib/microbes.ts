// Curated microbe library used across the app.

export type MicrobeMorphology = "rod" | "coccus" | "spiral" | "filamentous" | "yeast";
export type GramType = "positive" | "negative" | "acid-fast" | "fungus";

export interface Strain {
  id: string;
  name: string;
  resistance: string[];
  notes: string;
}

export interface Microbe {
  id: string;
  name: string;
  scientific: string;
  category: "bacteria" | "fungus" | "mycobacteria";
  gram: GramType;
  morphology: MicrobeMorphology;
  color: string; // hsl token-friendly raw HSL string for 3D
  threat: "low" | "moderate" | "high" | "critical";
  diseases: string[];
  about: string;
  strains: Strain[];
}

export const MICROBES: Microbe[] = [
  {
    id: "ecoli",
    name: "E. coli",
    scientific: "Escherichia coli",
    category: "bacteria",
    gram: "negative",
    morphology: "rod",
    color: "186 90% 50%",
    threat: "high",
    diseases: ["UTI", "Sepsis", "Gastroenteritis"],
    about: "Gram-negative rod, common gut commensal; pathogenic strains cause UTIs and bloodstream infections.",
    strains: [
      { id: "k12", name: "K-12 MG1655", resistance: [], notes: "Lab reference strain, fully susceptible." },
      { id: "o157", name: "O157:H7", resistance: ["streptomycin"], notes: "Shiga-toxin producing, foodborne." },
      { id: "esbl", name: "ESBL-producing", resistance: ["β-lactams", "cephalosporins"], notes: "Extended-spectrum β-lactamase." },
    ],
  },
  {
    id: "saureus",
    name: "S. aureus",
    scientific: "Staphylococcus aureus",
    category: "bacteria",
    gram: "positive",
    morphology: "coccus",
    color: "35 92% 55%",
    threat: "critical",
    diseases: ["Skin infection", "Pneumonia", "Endocarditis"],
    about: "Gram-positive cocci in clusters; MRSA is a WHO priority pathogen.",
    strains: [
      { id: "atcc25923", name: "ATCC 25923", resistance: [], notes: "Reference susceptible strain." },
      { id: "mrsa", name: "MRSA USA300", resistance: ["methicillin", "oxacillin"], notes: "Community-acquired MRSA." },
      { id: "vrsa", name: "VRSA", resistance: ["vancomycin", "methicillin"], notes: "Vancomycin-resistant — last-line failure." },
    ],
  },
  {
    id: "mtb",
    name: "M. tuberculosis",
    scientific: "Mycobacterium tuberculosis",
    category: "mycobacteria",
    gram: "acid-fast",
    morphology: "rod",
    color: "152 65% 45%",
    threat: "critical",
    diseases: ["Tuberculosis"],
    about: "Acid-fast bacillus with waxy mycolic-acid cell wall; #1 infectious killer globally.",
    strains: [
      { id: "h37rv", name: "H37Rv", resistance: [], notes: "Reference virulent lab strain." },
      { id: "mdr", name: "MDR-TB", resistance: ["isoniazid", "rifampicin"], notes: "Multidrug-resistant TB." },
      { id: "xdr", name: "XDR-TB", resistance: ["isoniazid", "rifampicin", "fluoroquinolones"], notes: "Extensively drug-resistant." },
    ],
  },
  {
    id: "paeruginosa",
    name: "P. aeruginosa",
    scientific: "Pseudomonas aeruginosa",
    category: "bacteria",
    gram: "negative",
    morphology: "rod",
    color: "152 70% 50%",
    threat: "critical",
    diseases: ["VAP", "Cystic-fibrosis lung infection", "Burn wound"],
    about: "Gram-negative rod, intrinsically resistant; major nosocomial threat.",
    strains: [
      { id: "pao1", name: "PAO1", resistance: [], notes: "Reference lab strain." },
      { id: "carbR", name: "Carbapenem-R", resistance: ["meropenem", "imipenem"], notes: "Loss of OprD porin." },
    ],
  },
  {
    id: "kpneumoniae",
    name: "K. pneumoniae",
    scientific: "Klebsiella pneumoniae",
    category: "bacteria",
    gram: "negative",
    morphology: "rod",
    color: "210 80% 55%",
    threat: "critical",
    diseases: ["Pneumonia", "Bloodstream infection"],
    about: "Encapsulated Gram-negative; CRKP is a top WHO priority.",
    strains: [
      { id: "atcc13883", name: "ATCC 13883", resistance: [], notes: "Reference strain." },
      { id: "kpc", name: "KPC-producing", resistance: ["carbapenems"], notes: "Klebsiella-pneumoniae carbapenemase." },
    ],
  },
  {
    id: "calbicans",
    name: "C. albicans",
    scientific: "Candida albicans",
    category: "fungus",
    gram: "fungus",
    morphology: "yeast",
    color: "280 60% 60%",
    threat: "moderate",
    diseases: ["Candidiasis", "Bloodstream infection"],
    about: "Polymorphic yeast; common opportunistic pathogen.",
    strains: [
      { id: "sc5314", name: "SC5314", resistance: [], notes: "Reference clinical isolate." },
      { id: "fluR", name: "Fluconazole-R", resistance: ["fluconazole"], notes: "ERG11 mutation." },
    ],
  },
];

export const ASSAYS = [
  { id: "mic", name: "MIC", description: "Minimum Inhibitory Concentration (µg/mL)" },
  { id: "mbc", name: "MBC", description: "Minimum Bactericidal Concentration (µg/mL)" },
  { id: "log_reduction", name: "Log-Reduction", description: "CFU log reduction at 1× MIC over 24h" },
  { id: "permeability", name: "Membrane Permeability", description: "Predicted uptake class" },
  { id: "resistance", name: "Resistance Risk", description: "Likelihood of resistance development" },
];

export const SAMPLE_DRUGS = [
  { name: "Ciprofloxacin", smiles: "OC(=O)c1cn(C2CC2)c2cc(N3CCNCC3)c(F)cc2c1=O" },
  { name: "Amoxicillin", smiles: "CC1(C)SC2C(NC(=O)C(N)c3ccc(O)cc3)C(=O)N2C1C(=O)O" },
  { name: "Vancomycin (simplified)", smiles: "CC(C)CC(NC(=O)C(N)CC(=O)N)C(=O)O" },
  { name: "Isoniazid", smiles: "NNC(=O)c1ccncc1" },
  { name: "Fluconazole", smiles: "OC(Cn1cncn1)(Cn2cncn2)c3ccc(F)cc3F" },
];
