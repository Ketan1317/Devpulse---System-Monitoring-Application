import type { ComponentType, CSSProperties, ReactNode } from "react";
import { Activity, AlertCircle, ArrowLeft, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { apiErrorMessage } from "@/api/errorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type Icon = ComponentType<{ size?: number; strokeWidth?: number; className?: string; "aria-hidden"?: boolean }>;

export function Brand() {
  return <span className="inline-flex items-center gap-2.5 font-semibold tracking-tight"><img src="/devpulse.svg" alt="" width={32} height={32} className="size-8 shrink-0" />DevPulse</span>;
}

export function PageHeader({ title, description, actions, back }: {
  title: string; description?: ReactNode; actions?: ReactNode; back?: { to: string; label: string };
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {back && <Link className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground" to={back.to}><ArrowLeft size={14} aria-hidden />{back.label}</Link>}
        <h1 className="page-title">{title}</h1>
        {description && <div className="label-muted mt-1.5 break-words">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, subtitle, action, children, className = "" }: {
  title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`surface ${className}`}>
      {title && <header className="surface-head"><div className="min-w-0"><h2 className="break-words font-semibold tracking-tight">{title}</h2>{subtitle && <p className="label-muted mt-0.5">{subtitle}</p>}</div>{action}</header>}
      {children}
    </section>
  );
}

export function Status({ tone = "muted", children }: { tone?: "success" | "warning" | "danger" | "muted"; children: ReactNode }) {
  return <span className="status-pill" style={{ "--status": `var(--${tone === "muted" ? "muted-foreground" : tone})` } as CSSProperties}><span className="status-dot" aria-hidden />{children}</span>;
}

export function StatePanel({ title, description, icon: Glyph = Activity, action }: {
  title: string; description?: string; icon?: Icon; action?: ReactNode;
}) {
  return <Panel><div className="grid min-h-48 justify-items-center content-center gap-2 p-6 text-center"><span className="grid size-9 place-items-center rounded-lg border border-border bg-background text-muted-foreground"><Glyph size={17} aria-hidden /></span><p className="mt-1 font-medium">{title}</p>{description && <p className="label-muted max-w-sm">{description}</p>}{action && <div className="mt-2">{action}</div>}</div></Panel>;
}

export function LoadError({ title, error, retry }: { title: string; error?: unknown; retry: () => void }) {
  return <div role="alert"><StatePanel icon={AlertCircle} title={title}
    description={apiErrorMessage(error, "There was a problem fetching this data.")}
    action={<Button variant="outline" onClick={retry}>Try again</Button>} /></div>;
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <div className="relative w-full sm:max-w-xs"><Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden /><Input type="search" aria-label={placeholder} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-9 bg-background pl-9" /></div>;
}

export function Metrics({ items }: { items: { label: string; value: ReactNode; icon: Icon; tone?: "success" | "warning" | "danger" | "signal" | "muted" }[] }) {
  return <dl className="surface metric-grid">{items.map(({ label, value, icon: Glyph, tone = "muted" }) =>
    <div className="metric-cell" key={label}><dt className="flex items-center justify-between gap-2 text-xs text-muted-foreground">{label}<Glyph size={15} strokeWidth={1.65} className="shrink-0" aria-hidden /></dt><dd className="metric-value mt-3" style={tone !== "muted" ? { color: `var(--${tone})` } : undefined}>{value}</dd></div>
  )}</dl>;
}

export function TableSkeleton({ rows = 4, compact = false }: { rows?: number; compact?: boolean }) {
  return <div className="grid" role="status" aria-label="Loading rows"><div className="border-b border-border bg-background px-4 py-3"><Skeleton className="h-3 w-1/3" /></div>{Array.from({ length: rows }, (_, i) => <div key={i} className={`flex ${compact ? "h-10" : "h-[58px]"} items-center gap-5 border-b border-border px-4 last:border-0`}><Skeleton className="h-3 w-1/3" /><Skeleton className="ml-auto h-3 w-1/6" /><Skeleton className="h-3 w-1/6" /></div>)}</div>;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const clockFormatter = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

export function Timestamp({ value, compact = false }: { value?: string | null; compact?: boolean }) {
  if (!value) return <span className="text-muted-foreground">Pending</span>;
  const date = new Date(value);
  return <time dateTime={value} title={date.toLocaleString()} className="mono text-xs whitespace-nowrap">{(compact ? clockFormatter : dateFormatter).format(date)}</time>;
}
