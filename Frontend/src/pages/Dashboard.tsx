import { useState } from "react";
import { Activity, ArrowRight, CircleAlert, Gauge, Globe, Monitor, Plus, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useDashboard } from "@/queries/queries";
import { HealthRing, MonitorPlot } from "@/components/monitor-charts";
import { LoadError, Metrics, PageHeader, Panel, StatePanel, Status, Timestamp } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { OverviewLoading } from "@/components/route-loading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Dashboard() {
  const { data, error, isPending, refetch } = useDashboard();
  const [chart, setChart] = useState("latency");
  if (isPending) return <OverviewLoading />;

  const actions = <Button asChild><Link to="/monitors/create"><Plus aria-hidden />New monitor</Link></Button>;

  const metrics = [
    { label: "Total monitors", value: data?.totalMonitors, icon: Monitor },
    { label: "Overall uptime", value: data && (data.totalMonitors ? `${data.overallUptime.toFixed(2)}%` : "—"), icon: ShieldCheck, tone: "success" as const },
    { label: "Average latency", value: data && (data.totalMonitors ? `${Math.round(data.averageLatency)} ms` : "—"), icon: Gauge },
    { label: "Active incidents", value: data?.activeIncidents, icon: CircleAlert, tone: data?.activeIncidents ? "warning" as const : "muted" as const },
  ];

  return (
    <div className="page-flow">
      <PageHeader title="Overview" description="Uptime, performance, and incidents across your services." actions={data?.totalMonitors === 0 ? undefined : actions} />
      {!data ? <LoadError title="Could not load the dashboard" error={error} retry={() => void refetch()} /> : <>
        <Metrics items={metrics} />
        <div className="chart-grid">
          <Tabs value={chart} onValueChange={setChart} className="min-w-0">
            <Panel title="Monitor performance" subtitle="Across your monitored endpoints" action={
              <TabsList aria-label="Performance metric">
                <TabsTrigger value="latency">Latency</TabsTrigger>
                <TabsTrigger value="uptime">Uptime</TabsTrigger>
              </TabsList>
            }>
              {["latency", "uptime"].map((mode) => <TabsContent key={mode} value={mode} className="chart-body">
                <MonitorPlot unit={mode === "uptime" ? "%" : "ms"} data={data.monitors.map((monitor) => ({ label: monitor.name, value: mode === "uptime" ? monitor.uptime : Math.round(monitor.avgLatency) }))} />
              </TabsContent>)}
            </Panel>
          </Tabs>
          <Panel title="Monitor health" subtitle="Current status">
            <div className="chart-body"><HealthRing healthy={data.healthyMonitors} down={data.downMonitors} emptyLabel="No monitors" /></div>
          </Panel>
        </div>

        <Panel title="Monitored services" action={<Button asChild variant="outline" size="sm"><Link to="/monitors">View all <ArrowRight aria-hidden /></Link></Button>}>
          {data.monitors.length === 0 ?
            <StatePanel icon={Activity} title="No monitors yet" description="Add an endpoint to start tracking uptime and latency." action={actions} /> :
            <div className="table-scroll">
              <table className="data-table" aria-label="Monitored services">
                <thead><tr><th scope="col">Service</th><th scope="col">Status</th><th scope="col" className="hidden sm:table-cell">Uptime</th><th scope="col" className="hidden md:table-cell">Latency</th><th scope="col" className="hidden xl:table-cell">Incidents</th><th scope="col" className="hidden lg:table-cell">Last checked</th></tr></thead>
                <tbody>{data.monitors.map((monitor) => <tr key={monitor.id}>
                  <td><Link to={`/monitors/${monitor.id}`} className="flex min-w-0 items-center gap-2.5 hover:underline underline-offset-4"><span className="hidden size-8 shrink-0 place-items-center rounded-md border border-border bg-background text-muted-foreground min-[420px]:grid"><Globe size={15} aria-hidden /></span><span className="min-w-0"><span className="block break-words font-medium">{monitor.name}</span><span className="mono label-muted block max-w-[46vw] truncate text-[11px] sm:max-w-[215px]" title={monitor.url}>{monitor.url}</span></span></Link></td>
                  <td><Status tone={monitor.lastCheckedAt ? monitor.status === "UP" ? "success" : "danger" : "muted"}>{monitor.lastCheckedAt ? monitor.status === "UP" ? "Operational" : "Down" : "Pending"}</Status></td>
                  <td className="mono hidden text-xs sm:table-cell">{monitor.uptime.toFixed(2)}%</td>
                  <td className="mono hidden whitespace-nowrap text-xs md:table-cell">{Math.round(monitor.avgLatency)} ms</td>
                  <td className="mono hidden text-xs xl:table-cell">{monitor.incidentsCount}</td>
                  <td className="hidden lg:table-cell"><Timestamp value={monitor.lastCheckedAt} /></td>
                </tr>)}</tbody>
              </table>
            </div>}
        </Panel>
      </>}
    </div>
  );
}
