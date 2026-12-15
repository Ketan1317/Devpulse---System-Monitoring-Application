import { NavLink, Link, useLocation } from "react-router-dom";
import { Activity, Brain, ChevronRight, ChevronsUpDown, CircleAlert, LayoutDashboard, LogOut, Menu, Monitor, Plus, Settings, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { dashboardQuery, incidentsQuery, monitorsQuery, profileQuery } from "@/queries/queries";
import { useAuth } from "@/context/authContext";
import { Brand } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState } from "react";

const links = [
  { title: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { title: "Monitors", path: "/monitors", icon: Monitor },
  { title: "Monitor Checks", path: "/monitor-checks", icon: Activity },
  { title: "Incidents", path: "/incidents", icon: CircleAlert },
  { title: "AI Insights", path: "/ai-insights", icon: Brain },
  { title: "Settings", path: "/settings", icon: Settings },
];

function Navigation({ close }: { close?: () => void }) {
  const client = useQueryClient();

  function prefetch(path: string) {
    switch (path) {
      case "/dashboard":
        void client.prefetchQuery(dashboardQuery);
        void import("@/pages/Dashboard");
        break;
      case "/monitors":
      case "/ai-insights":
      case "/monitor-checks":
        void client.prefetchQuery(monitorsQuery);
        break;
      case "/incidents":
        void client.prefetchQuery(incidentsQuery);
        break;
      case "/settings":
        void client.prefetchQuery(profileQuery);
        break;
    }
  }

  return <nav aria-label="Workspace" className="grid gap-1">
    {links.map(({ title, path, icon: Icon }) =>
      <NavLink key={path} to={path}
        onMouseEnter={() => prefetch(path)} onFocus={() => prefetch(path)} onClick={close}
        className="nav-item">
        <Icon size={16} strokeWidth={1.65} aria-hidden />{title}
      </NavLink>
    )}
  </nav>;
}

export function Sidebar() {
  const { pathname } = useLocation();
  const showCreateShortcut = !["/dashboard", "/monitors", "/monitors/create"].includes(pathname);

  return <aside className="side-rail flex flex-col">
    <div className="flex h-[61px] items-center border-b border-border px-4"><Link to="/dashboard" aria-label="DevPulse overview"><Brand /></Link></div>
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
      <div className="mb-2 px-2 text-xs text-muted-foreground">Workspace</div>
      <Navigation />
      {showCreateShortcut && <div className="mt-auto pt-5"><Button asChild variant="outline" className="w-full justify-start"><Link to="/monitors/create"><Plus aria-hidden />New monitor</Link></Button></div>}
    </div>
  </aside>;
}

export default function Navbar() {
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = pathname === "/monitors/create" ? "New monitor" : links.find(({ path }) => pathname === path || pathname.startsWith(path + "/"))?.title;

  return <header className="top-bar">
    <div className="mx-auto flex h-[60px] w-full max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6 min-[1051px]:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <div className="min-[901px]:hidden">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Open navigation"><Menu aria-hidden /></Button></DialogTrigger>
            <DialogContent className="max-w-xs" onCloseAutoFocus={() => setMenuOpen(false)}>
              <DialogTitle><Brand /></DialogTitle>
              <Navigation close={() => setMenuOpen(false)} />
              <Button variant="outline" asChild><Link to="/monitors/create" onClick={() => setMenuOpen(false)}><Plus aria-hidden />New monitor</Link></Button>
            </DialogContent>
          </Dialog>
        </div>
        <Link to="/dashboard" className="text-xs text-muted-foreground hover:text-foreground">DevPulse</Link>
        <ChevronRight size={13} className="shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate text-xs font-medium">{current ?? "Workspace"}</span>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button size="sm" variant="outline" aria-label="Account menu"><UserRound aria-hidden /><span className="hidden sm:inline">Account</span><ChevronsUpDown className="size-3 text-muted-foreground" aria-hidden /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem asChild><Link to="/settings"><Settings aria-hidden />Settings</Link></DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={logout}><LogOut aria-hidden />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </header>;
}
