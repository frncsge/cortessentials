import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import type { AdminNotification } from "../types/notificationType";

export const ADMIN_NOTIFICATIONS_QUERY_KEY = [
  "admin",
  "notifications",
] as const;

const NOTIFICATIONS_LIMIT = 30;

async function fetchNotifications(): Promise<AdminNotification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(NOTIFICATIONS_LIMIT);

  if (error) {
    // Degrade cleanly if the notifications table hasn't been migrated yet
    if (error.code === "42P01" || error.code === "PGRST205") {
      return [];
    }
    throw error;
  }

  return (data ?? []) as AdminNotification[];
}

export function useNotifications() {
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ADMIN_NOTIFICATIONS_QUERY_KEY,
    queryFn: fetchNotifications,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: true,
  });

  const unreadCount = notifications.reduce(
    (count, item) => (item.is_read ? count : count + 1),
    0,
  );

  const markAsRead = useCallback(
    async (id: string) => {
      const target = queryClient
        .getQueryData<AdminNotification[]>(ADMIN_NOTIFICATIONS_QUERY_KEY)
        ?.find((item) => item.id === id);

      if (!target || target.is_read) return;

      const readAt = new Date().toISOString();
      const previous = queryClient.getQueryData<AdminNotification[]>(
        ADMIN_NOTIFICATIONS_QUERY_KEY,
      );

      queryClient.setQueryData<AdminNotification[]>(
        ADMIN_NOTIFICATIONS_QUERY_KEY,
        (prev = []) =>
          prev.map((item) =>
            item.id === id ? { ...item, is_read: true, read_at: readAt } : item,
          ),
      );

      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: readAt })
        .eq("id", id);

      if (error && previous) {
        queryClient.setQueryData(ADMIN_NOTIFICATIONS_QUERY_KEY, previous);
      }
    },
    [queryClient],
  );

  const markAllAsRead = useCallback(async () => {
    const previous = queryClient.getQueryData<AdminNotification[]>(
      ADMIN_NOTIFICATIONS_QUERY_KEY,
    );

    if (!previous?.some((item) => !item.is_read)) return;

    const readAt = new Date().toISOString();

    queryClient.setQueryData<AdminNotification[]>(
      ADMIN_NOTIFICATIONS_QUERY_KEY,
      (prev = []) =>
        prev.map((item) =>
          item.is_read ? item : { ...item, is_read: true, read_at: readAt },
        ),
    );

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: readAt })
      .eq("is_read", false);

    if (error) {
      queryClient.setQueryData(ADMIN_NOTIFICATIONS_QUERY_KEY, previous);
    }
  }, [queryClient]);

  return {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
  };
}

export function useNotificationsRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("admin-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const incoming = payload.new as AdminNotification;
          if (!incoming?.id) return;

          queryClient.setQueryData<AdminNotification[]>(
            ADMIN_NOTIFICATIONS_QUERY_KEY,
            (prev = []) => {
              const deduped = prev.filter((item) => item.id !== incoming.id);
              return [incoming, ...deduped].slice(0, NOTIFICATIONS_LIMIT);
            },
          );

          if (incoming.entity_type === "booking") {
            queryClient.invalidateQueries({
              queryKey: ["admin", "bookings"],
            });
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const updated = payload.new as AdminNotification;
          if (!updated?.id) return;

          queryClient.setQueryData<AdminNotification[]>(
            ADMIN_NOTIFICATIONS_QUERY_KEY,
            (prev = []) =>
              prev.map((item) => (item.id === updated.id ? updated : item)),
          );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const deletedId = (payload.old as { id?: string } | null)?.id;
          if (!deletedId) return;

          queryClient.setQueryData<AdminNotification[]>(
            ADMIN_NOTIFICATIONS_QUERY_KEY,
            (prev = []) => prev.filter((item) => item.id !== deletedId),
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
