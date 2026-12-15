import { useMutation, useQueryClient } from "@tanstack/react-query";
import { generateInsight } from "@/api/aiInsightApi";
import { createMonitor, deleteMonitor } from "@/api/monitorApi";
import { dashboardQuery, incidentsQuery, monitorQuery, monitorsQuery } from "./queries";
import { isActiveQueryClient } from "./queryClient";

export function useCreateMonitor() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: createMonitor,
    onSuccess: async ({ data }) => {
      await client.cancelQueries({ queryKey: monitorsQuery.queryKey });
      if (!isActiveQueryClient(client)) return;

      client.setQueryData(monitorQuery(data.id).queryKey, data);
      client.setQueryData(monitorsQuery.queryKey, (monitors) =>
        monitors && [...monitors.filter((monitor) => monitor.id !== data.id), data]
      );
      void client.invalidateQueries({ queryKey: monitorsQuery.queryKey });
      void client.invalidateQueries({ queryKey: dashboardQuery.queryKey });
    },
  });
}

export function useDeleteMonitor() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: deleteMonitor,
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: monitorsQuery.queryKey });
      if (!isActiveQueryClient(client)) throw new Error("Session changed");

      const monitors = client.getQueryData(monitorsQuery.queryKey);
      const index = monitors?.findIndex((monitor) => monitor.id === id) ?? -1;
      const removed = monitors?.[index];
      client.setQueryData(monitorsQuery.queryKey, (current) =>
        current?.filter((monitor) => monitor.id !== id)
      );
      return { removed, index };
    },
    onError: (_error, id, context) => {
      if (!isActiveQueryClient(client) || !context?.removed) return;

      const { removed, index } = context;
      client.setQueryData(monitorsQuery.queryKey, (current) => {
        if (!current || current.some((monitor) => monitor.id === id)) return current;
        return [...current.slice(0, index), removed, ...current.slice(index)];
      });
    },
    onSuccess: async (_response, id) => {
      await client.cancelQueries({ queryKey: monitorsQuery.queryKey });
      if (!isActiveQueryClient(client)) return;

      client.setQueryData(monitorsQuery.queryKey, (current) =>
        current?.filter((monitor) => monitor.id !== id)
      );
      client.removeQueries({ queryKey: monitorQuery(id).queryKey });
      void client.invalidateQueries({ queryKey: dashboardQuery.queryKey });
      void client.invalidateQueries({ queryKey: incidentsQuery.queryKey });
    },
    onSettled: () => {
      if (isActiveQueryClient(client)) {
        void client.invalidateQueries({ queryKey: monitorsQuery.queryKey });
      }
    },
  });
}

export const useGenerateInsight = () => useMutation({
  mutationFn: async (id: string) => (await generateInsight(id)).data,
});
