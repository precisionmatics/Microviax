import { Link, NavLink, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Atom } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { to: "/library", label: "Library" },
  { to: "/predict", label: "Predict" },
  { to: "/about", label: "Methodology" },
];

export function Nav() {
  const loc = useLocation();
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 glass">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center group">
          <div className="relative">
            <img 
              src="/Logo.png" 
              alt="Microviax Logo" 
              className="h-12 w-auto object-contain transition-transform group-hover:scale-105" 
            />
            <div className="absolute -inset-2 rounded-xl bg-primary/5 opacity-0 group-hover:opacity-100 blur-lg transition-opacity" />
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => cn(
                "px-4 py-2 text-sm font-medium rounded-md transition-colors",
                isActive
                  ? "text-foreground bg-secondary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              )}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a>
          </Button>
          <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90">
            <Link to="/predict">Start Prediction</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
