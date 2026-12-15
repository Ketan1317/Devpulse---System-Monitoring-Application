import type { ReactNode } from "react";
import { Activity, Eye, EyeOff } from "lucide-react";
import { Brand } from "@/components/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AuthShell({ title, description, children, footer }: {
  title: string; description: string; children: ReactNode; footer?: ReactNode;
}) {
  return <main className="auth-shell">
    <section className="relative grid min-h-[100svh] place-items-center px-5 py-20 sm:px-8">
      <div className="absolute top-6 left-6 sm:left-8"><Brand /></div>
      <div className="w-full max-w-[380px]">
        <h1 className="page-title">{title}</h1>
        <p className="label-muted mt-2 mb-7">{description}</p>
        {children}
        {footer && <div className="label-muted mt-6 border-t border-border pt-5">{footer}</div>}
      </div>
    </section>
    <aside className="auth-aside" aria-label="About DevPulse">
      <div className="max-w-sm">
        <div className="auth-signal mb-5"><Activity size={50} strokeWidth={1.1} className="mx-auto" aria-hidden /></div>
        <p className="text-xl font-semibold tracking-tight">Service monitoring</p>
        <p className="label-muted mt-2 leading-relaxed">Track uptime, inspect response times, and review incidents for your websites and APIs.</p>
      </div>
    </aside>
  </main>;
}

export function PasswordField({ value, onChange, shown, toggle, isNew = false }: {
  value: string; onChange: (value: string) => void; shown: boolean; toggle: () => void; isNew?: boolean;
}) {
  return <div className="field">
    <label htmlFor="auth-password">Password</label>
    <div className="relative">
      <Input id="auth-password" className="h-10 bg-background pr-10" type={shown ? "text" : "password"} value={value}
        onChange={(event) => onChange(event.target.value)} autoComplete={isNew ? "new-password" : "current-password"}
        minLength={isNew ? 8 : undefined} required />
      <Button type="button" variant="ghost" size="icon-sm" className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground" onClick={toggle} aria-label={shown ? "Hide password" : "Show password"}>
        {shown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </Button>
    </div>
  </div>;
}
