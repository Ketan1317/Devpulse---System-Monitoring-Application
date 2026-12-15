import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader, Panel } from "@/components/workspace";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiErrorMessage } from "@/api/errorMessage";
import { useCreateMonitor } from "@/queries/monitorMutations";
import type { CreateMonitorRequest, MonitorType } from "@/types/monitor";

export default function CreateMonitor() {
  const navigate = useNavigate();
  const { mutate, isPending } = useCreateMonitor();
  const [errorMessage, setErrorMessage] = useState<string>();

  const [formData, setFormData] = useState<CreateMonitorRequest>({
    name: "",
    url: "",
    type: "WEBSITE",
    intervalSeconds: 60,
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.name.trim()) return toast.error("Monitor name is required");
    if (!formData.url.trim()) return toast.error("URL is required");

    setErrorMessage(undefined);
    mutate(formData, {
      onSuccess: () => {
        toast.success("Monitor created");
        navigate("/monitors");
      },
      onError: (error) => {
        setErrorMessage(apiErrorMessage(error, "Could not create the monitor."));
      },
    });
  };

  return <div className="page-flow max-w-3xl">
    <PageHeader title="New monitor" description="Set up recurring health checks for a website or API." back={{ to: "/monitors", label: "Monitors" }} />
    <Panel title="Endpoint configuration">
      <form onSubmit={handleSubmit}>
        <div className="grid gap-5 p-5 sm:p-6">
          <div className="field"><label htmlFor="monitor-name">Monitor name</label><Input id="monitor-name" className="h-9 bg-background" placeholder="Production API" required value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} /></div>
          <div className="field"><label htmlFor="monitor-url">Endpoint URL</label><Input id="monitor-url" className="mono h-9 bg-background text-xs" type="url" placeholder="https://api.example.com/health" required value={formData.url} onChange={(event) => setFormData({ ...formData, url: event.target.value })} /><p className="label-muted text-xs">Use the full public HTTP or HTTPS URL.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field"><label htmlFor="monitor-type">Type</label><select id="monitor-type" className="field-select" value={formData.type} onChange={(event) => setFormData({ ...formData, type: event.target.value as MonitorType })}><option value="WEBSITE">Website</option><option value="API">API endpoint</option></select></div>
            <div className="field"><label htmlFor="monitor-interval">Check interval (seconds)</label><Input id="monitor-interval" className="mono h-9 bg-background" type="number" min={30} required value={formData.intervalSeconds || ""} onChange={(event) => setFormData({ ...formData, intervalSeconds: Number(event.target.value) })} /></div>
          </div>
          {errorMessage && <p className="text-sm text-[var(--danger)]" role="alert">{errorMessage}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-5 py-4 sm:px-6">
          <Button variant="outline" asChild><Link to="/monitors">Cancel</Link></Button>
          <Button type="submit" disabled={isPending}>{isPending && <LoaderCircle className="animate-spin" aria-hidden />}{isPending ? "Creating…" : "Create monitor"}</Button>
        </div>
      </form>
    </Panel>
  </div>;
}
