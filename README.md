# Microviax — Microbial Digital Twin

Microviax is a physics-driven antimicrobial prediction platform that models entire microorganisms — not just isolated proteins — by anchoring generative AI in **UniProt genomics**, **NVIDIA Boltz-1 structural folding**, and **Molecular Dynamics (MD)**.

## 🚀 Key Features

- **Microbial Digital Twin**: Simulates drug-pathogen interactions in a 16Å periodic box with Brownian solvent and ionic equilibration.
- **Genomic Anchoring**: Dynamically retrieves real-world antibiotic-resistance protein data (NDM-1, MecA, KPC) from UniProt/Swiss-Prot for every prediction.
- **Structural AI**: Integrates **NVIDIA Boltz-1 NIM** for real-time 3D biomolecular folding of predicted drug-target complexes.
- **Database Validation**: Automated cross-referencing against the **ChEMBL-34** bioactivity database for clinical literature alignment.
- **Molecular Input Hub**: Support for manual SMILES, **PubChem CID retrieval**, and direct **.SDF** file parsing.

## 🛠️ Technical Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Shadcn UI, Three.js, React-Three-Fiber.
- **Backend**: Supabase Edge Functions (Deno).
- **Inference**: Gemini 2.5 Flash, NVIDIA Boltz-1 NIM.
- **Data APIs**: UniProt REST, RCSB Protein Data Bank, PubChem PUG-REST, ChEMBL.

## 📦 Setup & Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/microviax.git
   cd microviax
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment**:
   Create a `.env` file in the root directory:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

4. **Start Development Server**:
   ```bash
   npm run dev
   ```

## 🧪 Methodology

Microviax anchors AI reasoning in a multi-stage pipeline:
1. **Cheminformatics**: Edge-computation of 14+ molecular descriptors.
2. **Genomics**: Real-time UniProt retrieval of resistance contexts.
3. **Reasoning**: Gemini-driven structural SAR and kill-curve prediction.
4. **MD Simulation**: Physics-based visualization of drug diffusion and membrane lysis.
5. **Structural Folding**: Real-time NVIDIA-accelerated drug-protein complex generation.

## ⚖️ License

Built for hackathon demonstration. MIT License.
