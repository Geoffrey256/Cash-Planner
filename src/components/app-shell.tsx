import { useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarCheck,
  FolderKanban,
  HandCoins,
  Home,
  FileDown,
  LayoutDashboard,
  Menu,
  PiggyBank,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { useScopeFilter, type ScopeFilter } from "@/components/scope-context";
import { SignInScreen } from "@/components/sign-in-screen";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type AppPath =
  | "/"
  | "/income"
  | "/cash-in"
  | "/cash-out"
  | "/investments"
  | "/debts"
  | "/projects"
  | "/plans"
  | "/household"
  | "/reports";

const NAV: { to: AppPath; label: string; icon: LucideIcon }[] = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/income", label: "Income streams", icon: TrendingUp },
  { to: "/cash-in", label: "Cash in", icon: ArrowDownCircle },
  { to: "/cash-out", label: "Cash out", icon: ArrowUpCircle },
  { to: "/investments", label: "Investments", icon: PiggyBank },
  { to: "/debts", label: "Debts & credits", icon: HandCoins },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/plans", label: "Cash plans", icon: CalendarCheck },
  { to: "/household", label: "Household", icon: Home },
  { to: "/reports", label: "Period reports", icon: FileDown },
];

const SCOPE_OPTIONS: { value: ScopeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
];

function isActive(pathname: string, to: AppPath): boolean {
  return to === "/" ? pathname === "/" : pathname.startsWith(to);
}

/**
 * The chrome around every page: sidebar on wide screens, a drawer on phones,
 * and the sign-in gate. Pages render their own header and content inside it.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { session, loading, email } = useAuth();
  const { pathname } = useLocation();

  if (pathname === "/forgot-password" || pathname === "/reset-password") return children;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading your ledger…</p>
      </div>
    );
  }

  if (!session) return <SignInScreen />;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <Brand />
        <NavList pathname={pathname} />
        <AccountFooter email={email} />
      </aside>

      <div className="lg:pl-64">
        <MobileBar email={email} pathname={pathname} />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 border-b border-sidebar-border px-5 py-5">
      <CompassIcon className="text-sidebar-primary" />
      <span className="display text-base">Cash Flow Compass</span>
    </div>
  );
}

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2.1 5-5 2.1 2.1-5z" />
    </svg>
  );
}

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {NAV.map((item) => {
        const active = isActive(pathname, item.to);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function AccountFooter({ email }: { email: string | null }) {
  return (
    <div className="border-t border-sidebar-border px-4 py-4">
      <p className="truncate text-xs text-muted-foreground">{email ?? "Signed in"}</p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2 w-full justify-start px-0 text-xs"
        onClick={() => supabase.auth.signOut()}
      >
        Sign out
      </Button>
    </div>
  );
}

function MobileBar({ email, pathname }: { email: string | null; pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
      <span className="display text-sm">Cash Flow Compass</span>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button type="button" variant="outline" size="icon" aria-label="Open navigation">
            <Menu className="size-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <span className="display text-sm">Cash Flow Compass</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <MobileNav pathname={pathname} onNavigate={() => setOpen(false)} />
            </div>
            <div className="border-t border-border px-4 py-4">
              <p className="truncate text-xs text-muted-foreground">{email ?? "Signed in"}</p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 w-full justify-start px-0 text-xs"
                onClick={() => supabase.auth.signOut()}
              >
                Sign out
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function MobileNav({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <nav className="space-y-1 px-3 py-4">
      {NAV.map((item) => {
        const active = isActive(pathname, item.to);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Page title, one-line description, and the page's primary action. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="space-y-1">
        <h1 className="display text-3xl">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** The All / Personal / Business switch shown on every page. */
export function ScopeSwitch() {
  const { scope, setScope } = useScopeFilter();

  return (
    <div className="inline-flex rounded-md border border-border bg-secondary p-0.5">
      {SCOPE_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setScope(option.value)}
          className={cn(
            "rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors",
            scope === option.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Empty state used by every list page before the user has added records. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
      <h3 className="display text-lg">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
