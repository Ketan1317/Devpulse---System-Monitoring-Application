import { queryOptions, skipToken, useQueries, useQuery } from "@tanstack/react-query";
import { getDashboard } from "@/api/dashboardApi";
import { getIncidents } from "@/api/incidentApi";
import { getMonitorById, getMonitorHistory, getMonitors } from "@/api/monitorApi";
import { getProfile } from "@/api/userProfile";

export const dashboardQuery = queryOptions({
  queryKey: ["dashboard"],
  queryFn: async ({ signal }) => (await getDashboard(signal)).data,
  staleTime: 25_000,
  refetchInterval: 30_000,
});

export const incidentsQuery = queryOptions({
  queryKey: ["incidents"],
  queryFn: async ({ signal }) => (await getIncidents(signal)).data,
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async ({ signal }) => (await getProfile(signal)).data,
  staleTime: 5 * 60_000,
});

export const monitorsQuery = queryOptions({
  queryKey: ["monitors", "list"],
  queryFn: async ({ signal }) => (await getMonitors(signal)).data,
  staleTime: 60_000,
});

export const monitorQuery = (id?: string) => queryOptions({
  queryKey: ["monitors", "detail", id],
  queryFn: id ? async ({ signal }) => (await getMonitorById(id, signal)).data : skipToken,
  staleTime: 60_000,
});

export const monitorHistoryQuery = (id?: string) => queryOptions({
  queryKey: ["monitors", "detail", id, "history"],
  queryFn: id ? async ({ signal }) => (await getMonitorHistory(id, signal)).data : skipToken,
});

export const useDashboard = () => useQuery(dashboardQuery);
export const useIncidents = () => useQuery(incidentsQuery);
export const useProfile = () => useQuery(profileQuery);
export const useMonitors = () => useQuery(monitorsQuery);
export const useMonitor = (id?: string) => useQuery(monitorQuery(id));
export const useMonitorHistory = (id?: string) => useQuery(monitorHistoryQuery(id));
export const useMonitorHistories = (ids: string[]) =>
  useQueries({ queries: ids.map(monitorHistoryQuery) });
