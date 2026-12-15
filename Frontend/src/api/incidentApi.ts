import api from "@/api/axios";
import type { IncidentResponse } from "@/types/monitor";

export const getIncidents = (signal?: AbortSignal) =>
  api.get<IncidentResponse[]>("/incidents", { signal });