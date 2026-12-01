
import {
  LayoutDashboard,
  Vote,
  Users,
  UserRound,
  Building2,
  GraduationCap,
  PanelsTopLeft,
  BarChart3,
  Settings,
  LogOut,
  X,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { authApi } from "@/api/auth-api";
import { useAuth } from "@/auth/AuthContext";
import { useState } from "react";

const navigationGroups = [
  {
    label: "OVERVIEW",
    items: [
      { title: "Dashboard", url: "/admin", icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: "ELECTION MANAGEMENT",
    items: [
      { title: "Voting Rooms", url: "/admin/voting-rooms", icon: Vote },
      { title: "Candidates", url: "/admin/candidates", icon: UserRound },
      { title: "Results", url: "/admin/results", icon: BarChart3 },
    ],
  },
  {
    label: "UNIVERSITY",
    items: [
      { title: "Students", url: "/admin/students", icon: Users },
      { title: "Departments", url: "/admin/departments", icon: Building2 },
      { title: "Academic Years", url: "/admin/academic-years", icon: GraduationCap },
      { title: "Sections", url: "/admin/sections", icon: PanelsTopLeft },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { title: "Settings", url: "/admin/settings", icon: Settings },
    ],
  },
];

interface AdminSidebarProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export default function AdminSidebar({
  mobileOpen,
  onMobileOpenChange,
}: AdminSidebarProps) {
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
      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={() => onMobileOpenChange(false)}
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col",
          "border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
          "transition-transform duration-200 ease-in-out",
          "md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Vote className="size-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold tracking-tight">
              Campus<span className="text-sidebar-primary">Vote</span>
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Admin Portal
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 md:hidden"
            aria-label="Close navigation"
            onClick={() => onMobileOpenChange(false)}
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Admin navigation"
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
                      end={"end" in item ? item.end : false}
                      onClick={() => onMobileOpenChange(false)}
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
                      <ChevronRight className="size-3.5 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-60" />
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer: administrator and sign out */}
        <div className="shrink-0 space-y-2 border-t border-sidebar-border p-3">
          <button
            type="button"
            onClick={() => {
              onMobileOpenChange(false);
              navigate("/admin/settings");
            }}
            className="flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent"
            aria-label="Open administrator settings"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground">
              <ShieldCheck className="size-4" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                Administrator
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user?.email ?? "Admin account"}
              </p>
            </div>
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
    </>
  );
}
