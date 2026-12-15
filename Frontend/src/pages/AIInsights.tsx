import { apiErrorMessage } from "@/api/errorMessage";
import { useState } from "react";
import { Brain, Globe, LoaderCircle, RefreshCw } from "lucide-react";
import { useGenerateInsight } from "@/queries/monitorMutations";
import { useMonitors } from "@/queries/queries";
import { LoadError, PageHeader, Panel, StatePanel, Status, TableSkeleton } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AIInsightResponse, MonitorResponse } from "@/types/monitor";

function InsightSection({ title, content }: { title: string; content: string | string[] }) {
  const lines = (Array.isArray(content) ? content : (content || "").split(/\n+/)).map((line) => line.trim()).filter(Boolean);
  return <section className="grid gap-2 border-t border-border pt-4">
    <h3 className="font-semibold">{title}</h3>
    {lines.length > 1 ? <ul className="grid list-inside list-disc gap-1 break-words text-muted-foreground">{lines.map((line, i) => <li key={i}>{line.replace(/^(?:[-•*]|\d+\.)\s*/, "")}</li>)}</ul> :
      <p className="break-words text-muted-foreground">{lines[0]?.replace(/^[-•*]\s+/, "") || "No details available."}</p>}
  </section>;
}

export default function AIInsights() {
  const { data, error, isPending, isFetching, refetch } = useMonitors();
  const analysis = useGenerateInsight();
  const [result, setResult] = useState<{ monitor: MonitorResponse; insight: AIInsightResponse } | null>(null);

  function generate(monitor: MonitorResponse) {
    analysis.mutate(monitor.id, { onSuccess: (insight) => setResult({ monitor, insight }) });
  }

  const errorMessage = apiErrorMessage(analysis.error, "Could not generate an insight.");
  const failed = data?.find(({ id }) => id === analysis.variables);

  return <div className="page-flow">
    <PageHeader title="AI Insights" description="Analyze a monitor’s recent health checks and performance."
      actions={<Button variant="outline" onClick={() => void refetch({ cancelRefetch: false })} disabled={isFetching}><RefreshCw className={isFetching ? "animate-spin" : undefined} aria-hidden />Refresh</Button>} />
    {analysis.isError && <div className="surface flex flex-wrap items-center justify-between gap-2 p-3" role="alert"><p className="text-[var(--danger)]">{errorMessage}</p>{failed && <Button variant="outline" size="sm" onClick={() => generate(failed)}>Try again</Button>}</div>}
    {!data && !isPending ? <LoadError title="Could not load monitors" error={error} retry={() => void refetch()} /> :
      <Panel title="Available monitors" subtitle="Choose an endpoint to generate an analysis">
        {isPending ? <TableSkeleton /> : data?.length === 0 ? <StatePanel title="No monitors to analyze" icon={Brain} description="Create a monitor and allow some checks to complete." /> :
          <div className="table-scroll"><table className="data-table" aria-label="Monitors available for analysis">
            <thead><tr><th scope="col">Monitor</th><th scope="col" className="hidden sm:table-cell">Status</th><th scope="col" className="text-right">Analysis</th></tr></thead>
            <tbody>{data?.map((monitor) => <tr key={monitor.id}>
              <td><div className="flex min-w-0 items-center gap-2"><Globe size={16} className="hidden shrink-0 text-muted-foreground md:block" aria-hidden /><div className="min-w-0"><p className="break-words font-medium">{monitor.name}</p><p className="mono max-w-[39vw] truncate text-[11px] text-muted-foreground sm:max-w-[260px]" title={monitor.url}>{monitor.url}</p></div></div></td>
              <td className="hidden sm:table-cell"><Status tone={monitor.active ? "success" : "muted"}>{monitor.active ? "Active" : "Paused"}</Status></td>
              <td className="text-right"><Button variant="outline" size="sm" aria-label="Generate insight" onClick={() => generate(monitor)} disabled={analysis.isPending}>
                {analysis.isPending && analysis.variables === monitor.id ? <><LoaderCircle className="animate-spin" aria-hidden />Analyzing</> : <><Brain aria-hidden /><span>Generate<span className="hidden min-[360px]:inline"> insight</span></span></>}
              </Button></td>
            </tr>)}</tbody>
          </table></div>}
      </Panel>}
    <Dialog open={!!result} onOpenChange={(open) => { if (!open) setResult(null); }}>
      {result && <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="pr-8"><DialogTitle className="break-words">{result.monitor.name}</DialogTitle><DialogDescription>Monitor analysis</DialogDescription></DialogHeader>
        <InsightSection title="Summary" content={result.insight.summary} />
        <InsightSection title="Possible causes" content={result.insight.possibleCause} />
        <InsightSection title="Recommendations" content={result.insight.recommendation} />
      </DialogContent>}
    </Dialog>
  </div>;
}
