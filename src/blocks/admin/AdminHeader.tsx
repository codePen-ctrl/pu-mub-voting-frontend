
import { useNavigate } from "react-router-dom";
import {
  Menu,
  Moon,
  Sun,
  Monitor,
  UserRound,
  ChevronRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useAuth } from "@/auth/AuthContext";
import { useTheme } from "@/components/theme-provider";

interface AdminHeaderProps {
  onMenuClick: () => void;
}

export default function AdminHeader({
  onMenuClick,
}: AdminHeaderProps) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur sm:px-6 lg:px-8">
      {/* Left: mobile menu and page title */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 shrink-0 md:hidden"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu className="size-5" />
        </Button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight">
            Admin Dashboard
          </h1>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Manage your campus elections
          </p>
        </div>
      </div>

      {/* Right: theme and administrator */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 rounded-lg"
              aria-label="Change appearance"
              title="Change appearance"
            >
              {theme === "dark" ? (
                <Moon className="size-4" />
              ) : theme === "light" ? (
                <Sun className="size-4" />
              ) : (
                <Monitor className="size-4" />
              )}
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem onClick={() => setTheme("light")}>
              <Sun className="mr-2 size-4" />
              Light
              {theme === "light" && (
                <span className="ml-auto text-xs text-primary">Active</span>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => setTheme("dark")}>
              <Moon className="mr-2 size-4" />
              Dark
              {theme === "dark" && (
                <span className="ml-auto text-xs text-primary">Active</span>
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => setTheme("system")}>
              <Monitor className="mr-2 size-4" />
              System
              {theme === "system" && (
                <span className="ml-auto text-xs text-primary">Active</span>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate("/admin/settings")}
          className="h-10 max-w-[44px] gap-2 rounded-lg px-1.5 sm:max-w-[220px] sm:px-3"
          aria-label="Open administrator settings"
          title="Administrator settings"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-4" />
          </span>

          <span className="hidden min-w-0 flex-col items-start sm:flex">
            <span className="max-w-[145px] truncate text-xs font-semibold">
              Administrator
            </span>
            <span className="max-w-[145px] truncate text-[11px] text-muted-foreground">
              {user?.email ?? "Admin account"}
            </span>
          </span>

          <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" />
        </Button>
      </div>
    </header>
  );
}
