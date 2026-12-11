import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deleteSettings,
  getSession,
  getState,
  getTimeline,
  putSettings,
  type AppState,
  type SettingsInput,
} from "./api";

export const queryKeys = {
  session: ["session"] as const,
  state: ["state"] as const,
  timeline: ["timeline"] as const,
};

export function sessionQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.session,
    queryFn: getSession,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function stateQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.state,
    queryFn: getState,
    staleTime: 30_000,
  });
}

export function timelineQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.timeline,
    queryFn: getTimeline,
    staleTime: 5 * 60_000,
  });
}

export function useSession() {
  return useQuery(sessionQueryOptions());
}

export function useAppState() {
  return useQuery(stateQueryOptions());
}

export function useTimeline() {
  return useQuery(timelineQueryOptions());
}

export function useSaveSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SettingsInput) => putSettings(input),
    onSuccess: (state: AppState) => {
      queryClient.setQueryData(queryKeys.state, state);
      void queryClient.invalidateQueries({ queryKey: queryKeys.timeline });
    },
  });
}

export function useResetSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteSettings(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.state });
      void queryClient.invalidateQueries({ queryKey: queryKeys.timeline });
    },
  });
}
