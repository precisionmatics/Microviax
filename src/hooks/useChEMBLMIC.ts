import { useState, useEffect } from "react";

export interface ChEMBLMICData {
  chemblId: string;
  name: string;
  studyCount: number;
  min: number;
  max: number;
  median: number;
  p25: number;
  p75: number;
}

export function useChEMBLMIC(drugName: string, scientificName: string) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ChEMBLMICData | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!drugName || drugName === "Candidate" || !scientificName) return;

    let cancelled = false;
    setLoading(true);
    setData(null);
    setNotFound(false);

    async function run() {
      try {
        // 1. Find molecule by preferred name
        const molResp = await fetch(
          `https://www.ebi.ac.uk/chembl/api/data/molecule?pref_name__iexact=${encodeURIComponent(drugName)}&format=json&limit=1`
        );
        const molData = await molResp.json();
        const mol = molData.molecules?.[0];
        if (!mol) { if (!cancelled) setNotFound(true); return; }

        const chemblId: string = mol.molecule_chembl_id;

        // 2. Fetch MIC bioactivities for this molecule + exact organism
        const actResp = await fetch(
          `https://www.ebi.ac.uk/chembl/api/data/activity?molecule_chembl_id=${chemblId}&standard_type=MIC&target_organism=${encodeURIComponent(scientificName)}&format=json&limit=500`
        );
        const actData = await actResp.json();
        const activities: any[] = actData.activities ?? [];

        // Parse and filter (remove extreme outliers > 1024 µg/mL)
        const values = activities
          .map((a) => parseFloat(a.standard_value))
          .filter((v) => !isNaN(v) && v > 0 && v <= 1024)
          .sort((a, b) => a - b);

        if (!values.length) { if (!cancelled) setNotFound(true); return; }

        const median = values[Math.floor(values.length / 2)];
        const p25 = values[Math.floor(values.length * 0.25)];
        const p75 = values[Math.floor(values.length * 0.75)];

        if (!cancelled) {
          setData({
            chemblId,
            name: mol.pref_name ?? drugName,
            studyCount: values.length,
            min: values[0],
            max: values[values.length - 1],
            median,
            p25,
            p75,
          });
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => { cancelled = true; };
  }, [drugName, scientificName]);

  return { loading, data, notFound };
}
