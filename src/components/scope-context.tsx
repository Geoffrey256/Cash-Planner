import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import type { Scope } from "@/lib/taxonomy";

export type ScopeFilter = "all" | Scope;

type ScopeContextValue = {
  scope: ScopeFilter;
  setScope: (value: ScopeFilter) => void;
};

const ScopeContext = createContext<ScopeContextValue>({
  scope: "all",
  setScope: () => {},
});

/**
 * Holds the personal / business filter the whole app shares, so every page
 * shows the same slice of money without each one re-asking.
 */
export function ScopeProvider({ children }: { children: ReactNode }) {
  const [scope, setScope] = useState<ScopeFilter>("all");
  const value = useMemo(() => ({ scope, setScope }), [scope]);

  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

export function useScopeFilter(): ScopeContextValue {
  return useContext(ScopeContext);
}

/** True when a row's scope passes the current filter. */
export function matchesScope(filter: ScopeFilter, value: string): boolean {
  return filter === "all" || filter === value;
}
