import { Activity, Gauge, History, Shield, TrendingUp } from "lucide-react";
import { useParams } from "react-router-dom";
import { useMonitor, useMonitorHistory } from "@/queries/queries";
import { HealthRing, MonitorPlot } from "@/components/monitor-charts";
import { CheckHistory } from "@/components/check-history";
import { LoadError, Metrics, PageHeader, Panel, Status, TableSkeleton } from "@/components/workspace";
import { MonitorLoading } from "@/components/route-loading";
import { Skeleton } from "@/components/ui/skeleton";

const date = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const back = { to: "/monitors", label: "Monitors" };

export default function MonitorDetails() {
  const { id } = useParams();
  const monitorResult = useMonitor(id);
  const historyResult = useMonitorHistory(id);
  const monitor = monitorResult.data;
  const history = historyResult.data;
  const recent = history?.slice(0, 50) ?? [];
  const passed = recent.filter((check) => check.healthy).length;
  const pending = historyResult.isPending;
  if (id && monitorResult.isPending && pending) return <MonitorLoading />;

  const metrics = [
    { label: "Recent uptime", value: recent.length ? `${((passed / recent.length) * 100).toFixed(2)}%` : "—", icon: TrendingUp },
    { label: "Average latency", value: recent.length ? `${Math.round(recent.reduce((sum, check) => sum + check.latencyMs, 0) / recent.length)} ms` : "—", icon: Gauge },
    { label: "Checks in history", value: history?.length ?? "—", icon: History },
    { label: "SSL remaining", value: monitor?.sslDaysRemaining == null ? "—" : `${monitor.sslDaysRemaining} days`, icon: Shield },
  ];

  return <div className="page-flow">
    <PageHeader title={monitor?.name ?? "Monitor"} back={back} description={monitor && <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><a href={monitor.url} target="_blank" rel="noopener noreferrer" className="mono break-all text-xs hover:underline">{monitor.url}</a><span className="text-xs md:hidden">{monitor.type === "API" ? "API" : "Website"} · Every {monitor.intervalSeconds} s</span></div>} actions={monitor && <Status tone={monitor.active ? "success" : "muted"}>{monitor.active ? "Active" : "Paused"}</Status>} />
    {monitorResult.isError && !monitor ? <LoadError title="Could not load the monitor" error={monitorResult.error} retry={() => void monitorResult.refetch()} /> :
      <>
        <Metrics items={metrics.map((metric) => ({ ...metric, value: pending ? <Skeleton className="h-6 w-20" /> : metric.value }))} />
        {historyResult.isError && !history ? <LoadError title="Could not load check history" error={historyResult.error} retry={() => void historyResult.refetch()} /> : <>
          <div className="chart-grid">
            <Panel title="Response time" subtitle="Most recent 50 checks"><div className="chart-body">{pending ? <Skeleton className="h-full w-full" /> : <MonitorPlot type="line" unit="ms" data={[...recent].reverse().map((item) => ({ label: date.format(new Date(item.checkedAt)), value: item.latencyMs }))} />}</div></Panel>
            <Panel title="Check results" subtitle="Most recent 50 checks"><div className="chart-body">{pending ? <div className="grid h-full place-items-center"><Skeleton className="size-32 rounded-full" /></div> : <HealthRing healthy={passed} down={recent.length - passed} healthyLabel="Passed" downLabel="Failed" />}</div></Panel>
          </div>
          <Panel title="Check history" action={<Activity size={16} className="text-muted-foreground" aria-hidden />}>{pending ? <TableSkeleton compact /> : <CheckHistory checks={history ?? []} />}</Panel>
        </>}
      </>}
  </div>;
}
