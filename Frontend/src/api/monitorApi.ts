import api from "@/api/axios"

import type {
  CreateMonitorRequest,
  UpdateMonitorRequest,
  MonitorResponse,
  MonitorHistoryResponse,
} from "@/types/monitor"

export const createMonitor = (data: CreateMonitorRequest) =>
  api.post<MonitorResponse>("/monitors", data)

export const getMonitors = (signal?: AbortSignal) => api.get<MonitorResponse[]>("/monitors", { signal })

export const getMonitorById = (id: string, signal?: AbortSignal) =>
  api.get<MonitorResponse>(`/monitors/${id}`, { signal })

export const updateMonitor = (id: string, data: UpdateMonitorRequest) =>
  api.put<MonitorResponse>(`/monitors/${id}`, data)

export const deleteMonitor = (id: string) => api.delete(`/monitors/${id}`)

export const getMonitorHistory = (monitorId: string, signal?: AbortSignal) =>
  api.get<MonitorHistoryResponse[]>(`/monitors/${monitorId}/history`, { signal })
