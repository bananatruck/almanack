"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { signUp } from "@/lib/auth-client";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import GoogleButton from "@/components/people/google-button";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    username: "",
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!form.username || form.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    } else if (!/^[a-zA-Z0-9]+$/.test(form.username)) {
      newErrors.username = "Username can only contain letters and numbers";
    } else if (form.username.length > 20) {
      newErrors.username = "Username must be 20 characters or less";
    }

    if (!form.name || form.name.length < 1) {
      newErrors.name = "Display name is required";
    }

    if (!form.email) {
      newErrors.email = "Email is required";
    }

    if (form.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }

    if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const result = await signUp.email({
        email: form.email,
        password: form.password,
        name: form.name,
        username: form.username,
      });

      if (result.error) {
        setErrors({ form: result.error.message || "Registration failed" });
      } else {
        router.push("/home");
        router.refresh();
      }
    } catch {
      setErrors({ form: "Something went wrong. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <p className="font-bold text-lg mb-6">Almanack</p>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Create your account
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Log what you watch and read
        </p>
      </div>

      {/* Register form */}
      <div className="glass-strong p-6 rounded-[var(--radius-xl)]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Username"
            placeholder="ada"
            value={form.username}
            onChange={(e) => updateField("username", e.target.value)}
            error={errors.username}
            helperText="3-20 characters, letters and numbers only"
            required
            autoComplete="username"
          />

          <Input
            label="Display Name"
            placeholder="Ada"
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            error={errors.name}
            required
            autoComplete="name"
          />

          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            error={errors.email}
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => updateField("password", e.target.value)}
            error={errors.password}
            helperText="At least 8 characters"
            required
            autoComplete="new-password"
          />

          <Input
            label="Confirm Password"
            type="password"
            placeholder="••••••••"
            value={form.confirmPassword}
            onChange={(e) => updateField("confirmPassword", e.target.value)}
            error={errors.confirmPassword}
            required
            autoComplete="new-password"
          />

          {errors.form && (
            <div className="px-3 py-2 rounded-[var(--radius-md)] bg-[var(--color-error-muted)] text-[var(--color-error)] text-sm">
              {errors.form}
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full mt-2">
            <UserPlus size={16} />
            Create Account
          </Button>
        </form>

        <GoogleButton />
      </div>

      {/* Login link */}
      <p className="mt-6 text-sm text-[var(--text-secondary)]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)] font-medium transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
