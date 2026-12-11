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

function stateQueryKey(demo: boolean) {
  return ["state", { demo }] as const;
}

function timelineQueryKey(demo: boolean) {
  return ["timeline", { demo }] as const;
}

export function sessionQueryOptions() {
  return queryOptions({
    queryKey: queryKeys.session,
    queryFn: getSession,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function stateQueryOptions(demo = false) {
  return queryOptions({
    queryKey: stateQueryKey(demo),
    queryFn: () => getState(demo),
    staleTime: 30_000,
  });
}

export function timelineQueryOptions(demo = false) {
  return queryOptions({
    queryKey: timelineQueryKey(demo),
    queryFn: () => getTimeline(demo),
    staleTime: 5 * 60_000,
  });
}

export function useSession() {
  return useQuery(sessionQueryOptions());
}

export function useAppState({ demo = false }: { demo?: boolean } = {}) {
  return useQuery(stateQueryOptions(demo));
}

export function useTimeline(demo = false) {
  return useQuery(timelineQueryOptions(demo));
}

export function useSaveSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SettingsInput) => putSettings(input),
    onSuccess: (state: AppState) => {
      queryClient.setQueryData(stateQueryKey(false), state);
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
