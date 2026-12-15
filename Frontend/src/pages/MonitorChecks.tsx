import { useState } from "react";
import { Activity, ArrowRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useMonitorHistories, useMonitors } from "@/queries/queries";
import { CheckHistory } from "@/components/check-history";
import { LoadError, PageHeader, Panel, SearchField, StatePanel, Status, TableSkeleton } from "@/components/workspace";
import { Button } from "@/components/ui/button";

export default function MonitorChecks() {
  const { data, error, isPending, refetch } = useMonitors();
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const visible = data?.filter(({ name, url }) => name.toLowerCase().includes(term) || url.toLowerCase().includes(term)) ?? [];
  const histories = useMonitorHistories(visible.map(({ id }) => id));

  return <div className="page-flow">
    <PageHeader title="Monitor checks" description="The latest HTTP responses and timings for each monitor." />
    <SearchField placeholder="Search monitors" value={search} onChange={setSearch} />
    {isPending ? <Panel title="Recent checks"><TableSkeleton compact /></Panel> : !data ? <LoadError title="Could not load monitors" error={error} retry={() => void refetch()} /> :
      visible.length === 0 ? <StatePanel title={term ? "No matching monitors" : "No monitors yet"} icon={term ? Search : Activity}
        action={term ? <Button variant="outline" onClick={() => setSearch("")}>Clear search</Button> : <Button asChild><Link to="/monitors/create">New monitor</Link></Button>} /> :
      <div className="grid gap-4">{visible.map((monitor, index) => {
        const history = histories[index];
        return <Panel key={monitor.id} title={monitor.name} subtitle="Latest 10 checks" action={<div className="flex items-center gap-2"><Status tone={monitor.active ? "success" : "muted"}>{monitor.active ? "Active" : "Paused"}</Status><Button asChild size="icon-sm" variant="ghost"><Link aria-label={`Details for ${monitor.name}`} to={`/monitors/${monitor.id}`}><ArrowRight aria-hidden /></Link></Button></div>}>
          {history.isPending ? <TableSkeleton rows={3} compact /> : history.data ? <CheckHistory checks={history.data.slice(0, 10)} /> : <div className="p-4"><LoadError title="Could not load recent checks" error={history.error} retry={() => void history.refetch()} /></div>}
        </Panel>;
      })}</div>}
  </div>;
}
