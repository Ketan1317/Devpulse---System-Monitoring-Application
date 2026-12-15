import { useState } from "react";
import { CircleAlert, ShieldCheck } from "lucide-react";
import { useIncidents } from "@/queries/queries";
import { LoadError, PageHeader, Panel, StatePanel, Status, TableSkeleton, Timestamp } from "@/components/workspace";
import { Button } from "@/components/ui/button";

export default function Incidents() {
  const { data, error, isPending, refetch } = useIncidents();
  const [filter, setFilter] = useState("all");
  const incidents = data?.filter(({ status }) => filter === "all" || status === filter) ?? [];

  return <div className="page-flow">
    <PageHeader title="Incidents" description="Review outages, recovery times, and affected endpoints." />
    {!data && !isPending ? <LoadError title="Could not load incidents" error={error} retry={() => void refetch()} /> :
      <Panel title="Incident history" action={<div role="group" aria-label="Incident status" className="control-group">
        {(["all", "OPEN", "RESOLVED"] as const).map((value) => <Button key={value} aria-pressed={filter === value} variant="ghost" size="sm" onClick={() => setFilter(value)}>{value === "all" ? "All" : value === "OPEN" ? "Open" : "Resolved"}</Button>)}
      </div>}>
        <div>
          {isPending ? <TableSkeleton /> : incidents.length === 0 ? <StatePanel icon={filter === "RESOLVED" ? CircleAlert : ShieldCheck} title={filter === "all" ? "No incidents recorded" : filter === "OPEN" ? "No open incidents" : "No resolved incidents"} description={filter === "all" ? "Disruptions will appear here when detected." : undefined} /> :
            <div className="table-scroll"><table className="data-table" aria-label="Incident history">
              <thead><tr><th scope="col">Monitor</th><th scope="col">Status</th><th scope="col" className="hidden sm:table-cell">Started</th><th scope="col" className="hidden md:table-cell">Resolved</th></tr></thead>
              <tbody>{incidents.map((incident) => <tr key={incident.id}>
                <td><p className="break-words font-medium">{incident.monitorName}</p><p className="label-muted mt-0.5 max-w-[40vw] break-words text-xs">{incident.reason}</p><div className="mt-1 sm:hidden"><Timestamp value={incident.startedAt} /></div></td>
                <td><Status tone={incident.status === "OPEN" ? "danger" : "success"}>{incident.status === "OPEN" ? "Open" : "Resolved"}</Status></td>
                <td className="hidden sm:table-cell"><Timestamp value={incident.startedAt} /></td>
                <td className="hidden md:table-cell">{incident.resolvedAt ? <Timestamp value={incident.resolvedAt} /> : <span className="text-muted-foreground">—</span>}</td>
              </tr>)}</tbody>
            </table></div>}
        </div>
      </Panel>}
  </div>;
}
