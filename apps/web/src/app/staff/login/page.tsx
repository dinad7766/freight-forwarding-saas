"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function StaffLoginPage() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${API_URL}/api/auth/dev/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setMessage(
            "Email or password was not accepted. Copy the .env password without its surrounding quotes.",
          );
        } else if (response.status === 400) {
          setMessage("Check the entered details and try again.");
        } else if (response.status === 404) {
          setMessage("Local development sign-in is unavailable on this API.");
        } else {
          setMessage(`Sign-in failed (HTTP ${response.status}).`);
        }
        return;
      }

      router.push("/staff");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <Link className="brand" href="/">
        <span className="brand-mark">T</span>
        <span className="brand-name">
          TRANSBEST
          <small>LOCAL STAFF PREVIEW</small>
        </span>
      </Link>
      <section className="auth-panel">
        <p className="eyebrow">STAFF WORKSPACE</p>
        <h1>Sign in</h1>
        <p className="auth-description">
          Use the local demo administrator credentials configured in
          <code> apps/api/.env</code>.
        </p>
        <form className="inquiry-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              autoComplete="username"
              maxLength={254}
              name="email"
              required
              type="email"
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              maxLength={200}
              minLength={12}
              name="password"
              required
              type="password"
            />
          </label>
          <button
            className="button button-dark form-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
          <p aria-live="polite" className="form-feedback" role="status">
            {message}
          </p>
        </form>
        <p className="auth-warning">
          Local development sign-in only. Production OIDC is not configured.
        </p>
      </section>
    </main>
  );
}
