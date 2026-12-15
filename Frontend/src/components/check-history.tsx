import type { MonitorHistoryResponse } from "@/types/monitor";
import { StatePanel, Status, Timestamp } from "@/components/workspace";

export function CheckHistory({ checks }: { checks: MonitorHistoryResponse[] }) {
  if (!checks.length) return <StatePanel title="No checks recorded" description="Results appear after the first scheduled check." />;
  return <div className="table-scroll"><table className="data-table" aria-label="Check history">
    <thead><tr><th scope="col">Checked at</th><th scope="col">Status</th><th scope="col" className="hidden sm:table-cell">HTTP</th><th scope="col" className="hidden min-[420px]:table-cell">Latency</th><th scope="col" className="hidden md:table-cell">Details</th></tr></thead>
    <tbody>{checks.map((check, index) => <tr key={`${check.checkedAt}-${index}`}>
      <td><Timestamp value={check.checkedAt} /><div className="mono mt-0.5 text-[10px] text-muted-foreground min-[420px]:hidden">{check.latencyMs} ms · {check.statusCode || "—"}</div></td>
      <td><Status tone={check.healthy ? "success" : "danger"}>{check.healthy ? "Passed" : "Failed"}</Status></td>
      <td className="mono hidden text-xs sm:table-cell">{check.statusCode || "—"}</td>
      <td className="mono hidden whitespace-nowrap text-xs min-[420px]:table-cell">{check.latencyMs} ms</td>
      <td className="hidden max-w-[350px] break-words text-xs text-muted-foreground md:table-cell">{check.errorMessage || "—"}</td>
    </tr>)}</tbody>
  </table></div>;
}
