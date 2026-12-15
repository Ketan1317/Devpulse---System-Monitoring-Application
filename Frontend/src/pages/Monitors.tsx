import { apiErrorMessage } from "@/api/errorMessage";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Ellipsis, Globe, Monitor, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useDeleteMonitor } from "@/queries/monitorMutations";
import { monitorHistoryQuery, monitorQuery, useMonitors } from "@/queries/queries";
import { LoadError, PageHeader, Panel, SearchField, StatePanel, Status, TableSkeleton } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { MonitorResponse } from "@/types/monitor";

export default function Monitors() {
  const client = useQueryClient();
  const { data, error, isPending, refetch } = useMonitors();
  const { mutate, isPending: isDeleting } = useDeleteMonitor();
  const [target, setTarget] = useState<MonitorResponse | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const term = search.trim().toLowerCase();
  const monitors = data?.filter((monitor) =>
    (filter === "all" || monitor.active === (filter === "active")) &&
    (monitor.name.toLowerCase().includes(term) || monitor.url.toLowerCase().includes(term))
  ) ?? [];

  function prefetch(id: string) {
    void client.prefetchQuery(monitorQuery(id));
    void client.prefetchQuery(monitorHistoryQuery(id));
    void import("./MonitorDetails");
  }

  function confirmDelete() {
    if (!target) return;
    const id = target.id;
    setTarget(null);
    mutate(id, {
      onSuccess: () => toast.success("Monitor deleted"),
      onError: (error) => toast.error(apiErrorMessage(error, "Could not delete the monitor.")),
    });
  }

  const addMonitor = <Button asChild><Link to="/monitors/create"><Plus aria-hidden />New monitor</Link></Button>;

  return <div className="page-flow">
    <PageHeader title="Monitors" description="Manage the websites and APIs DevPulse checks." actions={data?.length === 0 ? undefined : addMonitor} />
    {!data && !isPending ? <LoadError title="Could not load monitors" error={error} retry={() => void refetch()} /> : <>
      {(isPending || !!data?.length) && <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SearchField value={search} onChange={setSearch} placeholder="Search monitors" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="outline">{filter === "all" ? "All statuses" : filter === "active" ? "Active" : "Paused"} <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={filter} onValueChange={setFilter}>
              <DropdownMenuRadioItem value="all">All statuses</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="active">Active</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="paused">Paused</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>}
      {isPending ? <Panel><TableSkeleton /></Panel> : monitors.length === 0 ? <StatePanel icon={Monitor}
        title={data?.length ? "No matching monitors" : "No monitors yet"}
        description={data?.length ? "Adjust your search or status filter." : "Add an endpoint to start monitoring."}
        action={data?.length ? <Button variant="outline" onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</Button> : addMonitor} /> :
        <Panel><div className="table-scroll"><table className="data-table" aria-label="Monitors">
          <thead><tr><th scope="col">Endpoint</th><th scope="col">Status</th><th scope="col" className="hidden sm:table-cell">Type</th><th scope="col" className="hidden md:table-cell">Interval</th><th scope="col" className="hidden lg:table-cell">SSL remaining</th><th scope="col" className="w-13"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{monitors.map((monitor) => <tr key={monitor.id}>
            <td>
              <Link to={`/monitors/${monitor.id}`} onMouseEnter={() => prefetch(monitor.id)} onFocus={() => prefetch(monitor.id)} className="flex min-w-0 items-center gap-2.5 hover:underline underline-offset-4">
                <span className="hidden size-8 shrink-0 place-items-center rounded-md border border-border bg-background text-muted-foreground min-[420px]:grid"><Globe size={15} aria-hidden /></span>
                <span className="min-w-0"><span className="block break-words font-medium">{monitor.name}</span><span className="mono block max-w-[43vw] truncate text-[11px] text-muted-foreground sm:max-w-[230px]" title={monitor.url}>{monitor.url}</span></span>
              </Link>
            </td>
            <td><Status tone={monitor.active ? "success" : "muted"}>{monitor.active ? "Active" : "Paused"}</Status></td>
            <td className="mono hidden text-xs sm:table-cell">{monitor.type === "API" ? "API" : "Website"}</td>
            <td className="mono hidden whitespace-nowrap text-xs md:table-cell">{monitor.intervalSeconds} s</td>
            <td className="mono hidden whitespace-nowrap text-xs lg:table-cell">{monitor.sslDaysRemaining == null ? "—" : `${monitor.sslDaysRemaining} days`}</td>
            <td>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label={`Actions for ${monitor.name}`}><Ellipsis aria-hidden /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem asChild><Link to={`/monitors/${monitor.id}`}>View details</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><a href={monitor.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight aria-hidden />Open endpoint</a></DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" disabled={isDeleting} onSelect={() => setTarget(monitor)}><Trash2 aria-hidden />Delete monitor</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </td>
          </tr>)}</tbody>
        </table></div></Panel>}
    </>}
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) setTarget(null); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Delete monitor?</DialogTitle><DialogDescription className="break-words">This permanently deletes {target?.name} and its check history.</DialogDescription></DialogHeader>
        <DialogFooter><DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose><Button variant="destructive" disabled={isDeleting} onClick={confirmDelete}>Delete monitor</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
