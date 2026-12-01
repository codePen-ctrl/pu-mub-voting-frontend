
import {
  LayoutDashboard,
  Vote,
  UserRound,
  Trophy,
  GraduationCap,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { authApi } from "@/api/auth-api";
import { useAuth } from "@/auth/AuthContext";


const navigationGroups = [
  {
    label: "OVERVIEW",
    items: [
      {
        title: "Dashboard",
        url: "/student/dashboard",
        icon: LayoutDashboard,
        end: true,
        mobileTitle: "Home",
      },
    ],
  },
  {
    label: "Voting",
    items: [
      {
        title: "Voting Rooms",
        url: "/student/voting-rooms",
        icon: Vote,
        end: false,
        mobileTitle: "Rooms",
      },
      {
        title: "Results",
        url: "/student/voting-results",
        icon: Trophy,
        end: false,
        mobileTitle: "Results",
      },
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      {
        title: "My Profile",
        url: "/student/profile",
        icon: UserRound,
        end: false,
        mobileTitle: "Profile",
      },
    ],
  },
];


const mobileNavigation = navigationGroups.flatMap(
  (group) => group.items,
);

interface UserSidebarProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export default function UserSidebar({
  mobileOpen: _mobileOpen,
  onMobileOpenChange,
}: UserSidebarProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await authApi.logout();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      signOut();
      onMobileOpenChange(false);
      setIsLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 hidden w-64 flex-col",
          "border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
          "md:flex",
        ].join(" ")}
      >
        {/* Brand */}
        <NavLink
          to="/student/dashboard"
          className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Vote className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold tracking-tight">
              Campus<span className="text-sidebar-primary">Vote</span>
            </h1>

            <p className="text-[11px] text-muted-foreground">
              Student Community
            </p>
          </div>
        </NavLink>

        {/* Grouped navigation */}
        <nav
          aria-label="Student navigation"
          className="flex-1 space-y-5 overflow-y-auto px-3 py-5"
        >
          {navigationGroups.map((group) => (
            <div key={group.label} className="space-y-1.5">
              <p className="px-2 text-[10px] font-semibold tracking-wider text-muted-foreground">
                {group.label}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.url}
                      to={item.url}
                      end={item.end}
                      className={({ isActive }) =>
                        [
                          "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                          isActive
                            ? "bg-sidebar-primary text-sidebar-primary-foreground"
                            : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        ].join(" ")
                      }
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex-1">{item.title}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer: student account and sign out */}
        <div className="shrink-0 space-y-2 border-t border-sidebar-border p-3">
          <button
            type="button"
            onClick={() => navigate("/student/profile")}
            className="flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent"
            aria-label="Open student profile"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground">
              <GraduationCap className="size-4" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">Student</p>

              <p className="truncate text-[11px] text-muted-foreground">
                {user?.email ?? "Student account"}
              </p>
            </div>

            <ShieldCheck className="size-4 shrink-0 text-muted-foreground" />
          </button>

          <Button
            type="button"
            variant="ghost"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="h-9 w-full justify-start gap-2.5 px-2.5 text-xs text-sidebar-foreground/75 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="size-4" />
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </aside>

{/* Compact mobile bottom navigation */}
<nav
  aria-label="Student bottom navigation"
  className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
>
  <div className="mx-auto max-w-md rounded-2xl border border-border/70 bg-background/90 p-1.5 shadow-[0_8px_35px_rgba(0,0,0,0.10)] backdrop-blur-2xl">
    <div className="grid grid-cols-4 gap-1">
      {mobileNavigation.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.url}
            to={item.url}
            end={item.end}
            onClick={() => onMobileOpenChange(false)}
            aria-label={item.title}
            className="group flex min-w-0 flex-col items-center justify-center rounded-xl py-2 transition-colors duration-200"
          >
            {({ isActive }) => (
              <>
                <span
                  className={[
                    "flex size-9 items-center justify-center rounded-lg transition-colors duration-200 relative",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground group-hover:bg-muted/70 group-hover:text-foreground",
                  ].join(" ")}
                >

                  {isActive && (
                  <span className="absolute top-0 h-0.75 w-4 rounded-full bg-primary shadow-[0_0_10px_rgba(139,92,246,0.45)]" />
                )}

                  <Icon
                    className="size-5"
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                </span>

                <span
                  className={[
                    "mt-1 max-w-full truncate px-0.5 text-[10px] leading-tight",
                    isActive
                      ? "font-semibold text-primary"
                      : "font-medium text-muted-foreground",
                  ].join(" ")}
                >
                  {item.mobileTitle}
                </span>
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  </div>
</nav>

    </>
  );
}