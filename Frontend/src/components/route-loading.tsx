import { Activity, Gauge, CircleAlert, History, Monitor, Plus, Shield, ShieldCheck, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Metrics, PageHeader, Panel, TableSkeleton } from "@/components/workspace";

function ChartSkeleton({ title, subtitle, ring = false, controls = false }: { title: string; subtitle: string; ring?: boolean; controls?: boolean }) {
  return <Panel title={title} subtitle={subtitle} action={controls && <Skeleton className="h-8 w-[132px]" />}><div className="chart-body">{ring ? <div className="grid h-full place-items-center"><Skeleton className="size-32 rounded-full" /></div> : <Skeleton className="h-full w-full" />}</div></Panel>;
}

export function OverviewLoading() {
  return <div className="page-flow" aria-busy="true">
    <PageHeader title="Overview" description="Uptime, performance, and incidents across your services." actions={<Button asChild><Link to="/monitors/create"><Plus aria-hidden />New monitor</Link></Button>} />
    <Metrics items={[
      { label: "Total monitors", icon: Monitor },
      { label: "Overall uptime", icon: ShieldCheck },
      { label: "Average latency", icon: Gauge },
      { label: "Active incidents", icon: CircleAlert },
    ].map((metric) => ({ ...metric, value: <Skeleton className="h-6 w-19" /> }))} />
    <div className="chart-grid">
      <ChartSkeleton title="Monitor performance" subtitle="Across your monitored endpoints" controls />
      <ChartSkeleton title="Monitor health" subtitle="Current status" ring />
    </div>
    <Panel title="Monitored services" action={<Skeleton className="h-7 w-[77px]" />}><TableSkeleton /></Panel>
  </div>;
}

export function MonitorLoading() {
  return <div className="page-flow" aria-busy="true">
    <PageHeader title="Monitor" description={<Skeleton className="h-3 w-40" />} back={{ to: "/monitors", label: "Monitors" }} />
    <Metrics items={[
      { label: "Recent uptime", icon: TrendingUp },
      { label: "Average latency", icon: Gauge },
      { label: "Checks in history", icon: History },
      { label: "SSL remaining", icon: Shield },
    ].map((metric) => ({ ...metric, value: <Skeleton className="h-6 w-19" /> }))} />
    <div className="chart-grid">
      <ChartSkeleton title="Response time" subtitle="Most recent 50 checks" />
      <ChartSkeleton title="Check results" subtitle="Most recent 50 checks" ring />
    </div>
    <Panel title="Check history" action={<Activity size={16} className="text-muted-foreground" aria-hidden />}><TableSkeleton compact /></Panel>
  </div>;
}
