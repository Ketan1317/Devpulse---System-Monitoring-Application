import { useEffect, useRef, useState } from "react";
import { BACKEND_URL, refreshSession } from "@/api/axios";
import { loginUser } from "@/api/authApi";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/authContext";
import { LoaderCircle } from "lucide-react";
import { apiErrorMessage } from "@/api/errorMessage";
import { AuthShell, PasswordField } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const oauthErrorMessages = new Map([
  ["access_denied", "Provider sign-in was cancelled."],
  ["session_expired", "This sign-in attempt expired. Start again from the sign-in page."],
  ["auth_expired", "Your DevPulse session expired. Please sign in again."],
  ["service_unavailable", "DevPulse is temporarily unavailable. Please try again shortly."],
  ["provider_configuration", "The sign-in provider is misconfigured. Contact your DevPulse administrator."],
  ["google_email_unverified", "Verify your Google email address before signing in."],
  ["github_email_unverified", "Set and verify a primary email address on GitHub before signing in."],
  ["github_email_unavailable", "DevPulse could not verify your email with GitHub. Please try again."],
  ["account_conflict", "This email already belongs to a DevPulse account. Use its original sign-in method."],
  ["account_inactive", "This DevPulse account is inactive."],
  ["account_retry", "DevPulse could not finish signing you in. Please try again."],
]);

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { pathname, search, state } = useLocation();
  const handledCallback = useRef(false);

  useEffect(() => {
    if (!pathname.startsWith("/auth/") || handledCallback.current) return;
    handledCallback.current = true;

    if (pathname === "/auth/success") {
      void refreshSession()
        .then((session) => {
          login(session);
          navigate("/dashboard", { replace: true });
        })
        .catch((error: unknown) => {
          navigate("/login", {
            replace: true,
            state: { oauthError: apiErrorMessage(error, "DevPulse could not start your session. Please start provider sign-in again.") },
          });
        });
    } else {
      const reason = new URLSearchParams(search).get("reason") ?? "";
      navigate("/login", {
        replace: true,
        state: { oauthError: oauthErrorMessages.get(reason) ?? "Provider sign-in failed. Please try again." },
      });
    }
  }, [login, navigate, pathname, search]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();

  const [formData, setFormData] = useState({ email: "", password: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(undefined);

    try {
      const { data } = await loginUser(formData);
      login(data);
      toast.success("Welcome back to DevPulse");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(apiErrorMessage(error, "Could not sign in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const signInError = errorMessage ?? (typeof state?.oauthError === "string" ? state.oauthError : undefined)
    ?? oauthErrorMessages.get(new URLSearchParams(search).get("reason") ?? "");

  if (pathname.startsWith("/auth/")) return <AuthShell title="Signing in" description="Completing your provider sign-in."><div role="status"><LoaderCircle className="size-5 animate-spin text-muted-foreground" aria-label="Signing in" /></div></AuthShell>;

  return <AuthShell title="Sign in to DevPulse" description="Use your account to access your monitoring workspace."
    footer={<>New to DevPulse? <Link className="font-medium text-foreground underline underline-offset-4" to="/register">Create an account</Link></>}>
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="field"><label htmlFor="auth-email">Email address</label><Input id="auth-email" className="h-10 bg-background" type="email" placeholder="you@example.com" autoComplete="email" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} required /></div>
      <PasswordField value={formData.password} onChange={(password) => setFormData({ ...formData, password })} shown={showPassword} toggle={() => setShowPassword(!showPassword)} />
      {signInError && <p role="alert" className="text-sm text-[var(--danger)]">{signInError}</p>}
      <Button size="lg" type="submit" className="mt-1 h-10 w-full" disabled={loading}>{loading && <LoaderCircle className="animate-spin" aria-hidden />}{loading ? "Signing in…" : "Sign in"}</Button>
    </form>
    <div className="label-muted my-5 flex items-center gap-3 text-xs before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">Or continue with</div>
    <div className="grid grid-cols-2 gap-2.5"><Button asChild size="lg" variant="outline"><a href={`${BACKEND_URL}/oauth2/authorization/google`}>Google</a></Button><Button asChild size="lg" variant="outline"><a href={`${BACKEND_URL}/oauth2/authorization/github`}>GitHub</a></Button></div>
  </AuthShell>;
}
