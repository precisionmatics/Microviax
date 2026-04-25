import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-border/60 mt-32">
      <div className="container py-12 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="mb-4">
            <img 
              src="/Logo.png" 
              alt="Microviax Logo" 
              className="h-14 w-auto object-contain" 
            />
          </div>
          <p className="mt-3 text-sm text-muted-foreground max-w-md">
            A whole-microbe simulation and antimicrobial activity prediction platform.
            Predict MIC, MBC, mechanism of action and resistance risk for any candidate molecule
            against clinically relevant strains — in seconds.
          </p>
        </div>
        <div>
          <div className="text-authority text-muted-foreground mb-4">Platform</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/predict" className="hover:text-primary">Prediction Engine</Link></li>
            <li><Link to="/library" className="hover:text-primary">Microbe Library</Link></li>
            <li><Link to="/about" className="hover:text-primary">Methodology</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-authority text-muted-foreground mb-4">Resources</div>
          <ul className="space-y-2 text-sm">
            <li><a href="#" className="hover:text-primary">Whitepaper</a></li>
            <li><a href="#" className="hover:text-primary">API Docs</a></li>
            <li><a href="#" className="hover:text-primary">GitHub</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="container py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Microviax · Built for hackathon demonstration</div>
          <div className="font-mono">v0.1.0-alpha</div>
        </div>
      </div>
    </footer>
  );
}
