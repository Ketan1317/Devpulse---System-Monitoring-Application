import { useState } from "react";
import { loginUser, registerUser } from "@/api/authApi";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/authContext";
import { LoaderCircle } from "lucide-react";
import { apiErrorMessage } from "@/api/errorMessage";
import { AuthShell, PasswordField } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(undefined);

    let accountCreated = false;
    try {
      await registerUser(formData);
      accountCreated = true;
      const { data } = await loginUser({ email: formData.email, password: formData.password });
      login(data);
      toast.success("Welcome to DevPulse");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      if (accountCreated) {
        toast.error("Your account was created. Please sign in to continue.");
        navigate("/login", { replace: true });
      } else {
        setErrorMessage(apiErrorMessage(error, "Could not create the account."));
      }
    } finally {
      setLoading(false);
    }
  };

  return <AuthShell title="Create your account" description="Set up your DevPulse monitoring workspace."
    footer={<>Already have an account? <Link className="font-medium text-foreground underline underline-offset-4" to="/login">Sign in</Link></>}>
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="field"><label htmlFor="auth-name">Full name</label><Input id="auth-name" className="h-10 bg-background" autoComplete="name" placeholder="Alex Morgan" value={formData.fullName} onChange={(event) => setFormData({ ...formData, fullName: event.target.value })} required /></div>
      <div className="field"><label htmlFor="auth-email">Email address</label><Input id="auth-email" className="h-10 bg-background" type="email" autoComplete="email" placeholder="you@example.com" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} required /></div>
      <PasswordField value={formData.password} onChange={(password) => setFormData({ ...formData, password })} shown={showPassword} toggle={() => setShowPassword(!showPassword)} isNew />
      <p className="label-muted -mt-2 text-xs">Use at least 8 characters.</p>
      {errorMessage && <p role="alert" className="text-sm text-[var(--danger)]">{errorMessage}</p>}
      <Button size="lg" type="submit" className="mt-1 h-10 w-full" disabled={loading}>{loading && <LoaderCircle className="animate-spin" aria-hidden />}{loading ? "Creating account…" : "Create account"}</Button>
    </form>
  </AuthShell>;
}
