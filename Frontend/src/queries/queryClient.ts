import { QueryClient } from "@tanstack/react-query";
import { isAxiosError, isCancel } from "axios";

const retiredClients = new WeakSet<QueryClient>();

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 10 * 60_000,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: (failureCount, error) => {
          if (failureCount >= 1 || isCancel(error) || !isAxiosError(error)) return false;
          const status = error.response?.status;
          return status === undefined || status >= 500;
        },
      },
      mutations: { retry: false },
    },
  });
}

export function retireQueryClient(client: QueryClient) {
  retiredClients.add(client);
  client.clear();
}

export function isActiveQueryClient(client: QueryClient) {
  return !retiredClients.has(client);
}
