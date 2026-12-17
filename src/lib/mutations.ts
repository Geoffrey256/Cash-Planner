import { useMutation, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
type TableName = keyof Tables;

type QueryError = { message: string } | null;

/**
 * The Data API surface these helpers need. Keeping it here lets the hooks stay
 * generic over the table name while the call sites keep their full row types.
 */
type TableClient = {
  from: (table: string) => {
    insert: (values: Record<string, unknown>) => {
      select: () => Promise<{ error: QueryError }>;
    };
    update: (values: Record<string, unknown>) => {
      eq: (column: string, value: string) => Promise<{ error: QueryError }>;
    };
    delete: () => {
      eq: (column: string, value: string) => Promise<{ error: QueryError }>;
    };
  };
};

const client = supabase as unknown as TableClient;

/**
 * Inserts a row and refreshes the list it belongs to. The owner is taken from
 * the live session so a page never has to remember to pass it.
 */
export function useInsertRow<T extends TableName>(table: T, queryKey: T) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: Omit<Tables[T]["Insert"], "user_id">) => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user.id) throw new Error("You need to sign in first.");

      const { error } = await client
        .from(table)
        .insert({ ...values, user_id: session.user.id })
        .select();

      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      if (table === "debt_payments") queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}

/** Updates one row by id and refreshes its list. */
export function useUpdateRow<T extends TableName>(table: T, queryKey: T) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Tables[T]["Update"] }) => {
      const { error } = await client.from(table).update({ ...values }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      if (table === "debt_payments") queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}

/** Deletes one row by id and refreshes its list. */
export function useDeleteRow<T extends TableName>(table: T, queryKey: T) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await client.from(table).delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      if (table === "debt_payments") queryClient.invalidateQueries({ queryKey: ["debts"] });
    },
  });
}
