import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from "lucide-react";
import type { CalloutNote } from "../../types/portfolio";

interface MethodologyCalloutProps {
  callouts: CalloutNote[];
}

const VARIANT_STYLES = {
  methodology: {
    container: "border-stone-200 bg-stone-50/90 text-stone-800",
    icon: ShieldCheck,
    iconColor: "text-stone-600",
  },
  warning: {
    container: "border-amber-200/90 bg-amber-50/70 text-amber-950",
    icon: AlertTriangle,
    iconColor: "text-amber-700",
  },
  verdict: {
    container: "border-emerald-200/90 bg-emerald-50/70 text-emerald-950",
    icon: CheckCircle2,
    iconColor: "text-emerald-700",
  },
  info: {
    container: "border-slate-200 bg-slate-50/80 text-slate-900",
    icon: Info,
    iconColor: "text-slate-600",
  },
} as const;

export function MethodologyCallout({ callouts }: MethodologyCalloutProps) {
  if (callouts.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {callouts.map((note) => {
        const style = VARIANT_STYLES[note.variant ?? "methodology"];
        const Icon = style.icon;
        return (
          <aside
            key={note.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 ${style.container}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} aria-hidden="true" />
            <div className="space-y-1 text-xs leading-relaxed">
              <p className="font-semibold tracking-tight">{note.title}</p>
              <p className="opacity-90">{note.body}</p>
            </div>
          </aside>
        );
      })}
    </div>
  );
}
