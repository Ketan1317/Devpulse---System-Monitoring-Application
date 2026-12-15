import { LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useAuth } from "@/context/authContext";
import { useProfile } from "@/queries/queries";
import { useTheme } from "@/components/theme-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError, PageHeader, Panel, Status } from "@/components/workspace";

export default function Settings() {
  const { logout } = useAuth();
  const { data: profile, error, isPending, refetch } = useProfile();
  const { theme, setTheme } = useTheme();

  return <div className="page-flow max-w-4xl">
    <PageHeader title="Settings" description="Manage your profile, appearance, and session." />
    <Panel title="Profile" subtitle="Your DevPulse account information">
      {isPending ? <div className="grid gap-5 p-5" role="status" aria-label="Loading profile"><Skeleton className="size-12 rounded-full" /><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-48" /></div> :
        !profile ? <div className="p-4"><LoadError title="Could not load your profile" error={error} retry={() => void refetch()} /></div> :
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar className="size-12"><AvatarImage src={profile.avatarUrl ?? undefined} alt="" /><AvatarFallback><UserRound size={19} aria-hidden /></AvatarFallback></Avatar>
            <div className="min-w-0"><p className="break-words font-semibold">{profile.fullName}</p><p className="label-muted break-all">{profile.email}</p></div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4">
            <div><dt className="label-muted mb-1">Account status</dt><dd><Status tone={profile.active ? "success" : "muted"}>{profile.active ? "Active" : "Inactive"}</Status></dd></div>
            <div><dt className="label-muted mb-1">Member since</dt><dd className="mono text-xs">{new Date(profile.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</dd></div>
          </dl>
        </div>}
    </Panel>
    <Panel title="Appearance" subtitle="Choose how DevPulse looks on this device">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <span className="text-sm">Color theme</span>
        <div role="group" aria-label="Color theme" className="control-group">
          {([{ value: "dark", label: "Dark", icon: Moon }, { value: "light", label: "Light", icon: Sun }, { value: "system", label: "System", icon: Monitor }] as const)
            .map(({ value, label, icon: Icon }) => <Button key={value} variant="ghost" size="sm" aria-pressed={theme === value} onClick={() => setTheme(value)}><Icon aria-hidden />{label}</Button>)}
        </div>
      </div>
    </Panel>
    <Panel title="Session">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5"><p className="label-muted">End your current session on this device.</p><Button onClick={logout} variant="outline"><LogOut aria-hidden />Sign out</Button></div>
    </Panel>
  </div>;
}
