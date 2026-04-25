import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
} from "recharts";

// --- Population Dynamics Chart (Kill Curve) ---
export function PopulationDynamics({ kill, control }: { kill: number[]; control: number[] }) {
  const data = kill.map((k, i) => ({
    time: [0, 3, 6, 9, 12, 15, 18, 24][i],
    "Treated (1× MIC)": k,
    "Untreated Control": control[i],
  }));

  return (
    <div className="h-[300px] w-full mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorKill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(186 90% 42%)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(186 90% 42%)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorControl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(215 14% 42%)" stopOpacity={0.1} />
              <stop offset="95%" stopColor="hsl(215 14% 42%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis 
            dataKey="time" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            unit="h"
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            label={{ value: 'log10 CFU/mL', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 10, fill: 'hsl(var(--muted-foreground))' } }}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
          <Area
            type="monotone"
            dataKey="Untreated Control"
            stroke="hsl(215 14% 42%)"
            fillOpacity={1}
            fill="url(#colorControl)"
            strokeWidth={2}
            strokeDasharray="5 5"
          />
          <Area
            type="monotone"
            dataKey="Treated (1× MIC)"
            stroke="hsl(186 90% 42%)"
            fillOpacity={1}
            fill="url(#colorKill)"
            strokeWidth={3}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// --- Descriptor Radar Chart ---
export function DescriptorRadar({ d }: { d: any }) {
  // Normalize values for radar (rough estimation)
  const data = [
    { subject: 'MW', A: Math.min(100, (d.molecularWeight / 600) * 100), fullMark: 100 },
    { subject: 'LogP', A: Math.min(100, ((d.logP + 2) / 7) * 100), fullMark: 100 },
    { subject: 'HBD', A: Math.min(100, (d.hBondDonors / 10) * 100), fullMark: 100 },
    { subject: 'HBA', A: Math.min(100, (d.hBondAcceptors / 12) * 100), fullMark: 100 },
    { subject: 'TPSA', A: Math.min(100, (d.tpsa / 150) * 100), fullMark: 100 },
    { subject: 'RotB', A: Math.min(100, (d.rotatableBonds / 15) * 100), fullMark: 100 },
  ];

  return (
    <div className="h-[250px] w-full flex justify-center items-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
          <Radar
            name="Molecule"
            dataKey="A"
            stroke="hsl(186 90% 42%)"
            fill="hsl(186 90% 42%)"
            fillOpacity={0.4}
          />
          <Tooltip 
             contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "10px" }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
