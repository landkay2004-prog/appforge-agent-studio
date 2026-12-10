import { Link } from "@tanstack/react-router";
import { Braces } from "lucide-react";

export function ForgeLogo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-3" aria-label="Forge IA, accueil">
      <span className={`grid size-9 place-items-center rounded-xl transition-transform group-hover:-rotate-3 ${inverse ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-primary text-primary-foreground"}`}>
        <Braces className="size-4" strokeWidth={2.2} />
      </span>
      <span className={`text-[19px] font-bold tracking-[-0.045em] ${inverse ? "text-sidebar-foreground" : "text-foreground"}`}>
        forge<span className={inverse ? "text-sidebar-primary" : "text-success"}>·ia</span>
      </span>
    </Link>
  );
}
