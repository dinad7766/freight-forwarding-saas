"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface StaffUser {
  fullName: string;
  email: string;
  role: string;
  tenant: {
    displayName: string;
    slug: string;
  };
}

function isStaffUser(value: unknown): value is StaffUser {
  if (
    typeof value !== "object" ||
    value === null ||
    !("fullName" in value) ||
    !("email" in value) ||
    !("role" in value) ||
    !("tenant" in value) ||
    typeof value.tenant !== "object" ||
    value.tenant === null ||
    !("displayName" in value.tenant) ||
    !("slug" in value.tenant)
  ) {
    return false;
  }

  return (
    typeof value.fullName === "string" &&
    typeof value.email === "string" &&
    typeof value.role === "string" &&
    typeof value.tenant.displayName === "string" &&
    typeof value.tenant.slug === "string"
  );
}

export default function StaffHomePage() {
  const router = useRouter();
  const [user, setUser] = useState<StaffUser | null>(null);
  const [message, setMessage] = useState("Checking your local session…");

  useEffect(() => {
    const controller = new AbortController();

    async function loadUser() {
      try {
        const response = await fetch(`${API_URL}/api/staff/me`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          router.replace("/staff/login");
          return;
        }

        const body: unknown = await response.json();
        if (!isStaffUser(body)) {
          setMessage("The API returned an invalid staff profile.");
          return;
        }

        setUser(body);
        setMessage("");
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void loadUser();
    return () => controller.abort();
  }, [router]);

  async function signOut() {
    await fetch(`${API_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    router.replace("/staff/login");
  }

  return (
    <main className="auth-page">
      <header className="staff-header">
        <Link className="brand" href="/">
          <span className="brand-mark">T</span>
          <span className="brand-name">
            TRANSBEST
            <small>STAFF PREVIEW</small>
          </span>
        </Link>
        <button className="text-button" onClick={signOut} type="button">
          Sign out
        </button>
      </header>
      <section className="staff-panel">
        <p className="eyebrow">LOCAL STAFF WORKSPACE</p>
        <h1>Welcome{user ? `, ${user.fullName}` : ""}</h1>
        {user ? (
          <>
            <p className="auth-description">
              Signed in as {user.email} · {user.role.replaceAll("_", " ")}
            </p>
            <div className="staff-tenant">
              <span>Active company</span>
              <strong>{user.tenant.displayName}</strong>
              <small>/{user.tenant.slug}</small>
            </div>
            <div className="staff-tools">
              <Link className="staff-tool-link" href="/staff/inquiries">
                <span>INBOX</span>
                <strong>Website inquiries</strong>
                <small>Review messages and update their status ↗</small>
              </Link>
              <Link className="staff-tool-link" href="/staff/customers">
                <span>SALES</span>
                <strong>Customers</strong>
                <small>Manage customer records ↗</small>
              </Link>
              <Link className="staff-tool-link" href="/staff/shipments">
                <span>OPERATIONS</span>
                <strong>Shipment jobs</strong>
                <small>View jobs created from accepted quotes ↗</small>
              </Link>
              {user.role === "COMPANY_ADMIN" && (
                <Link className="staff-tool-link" href="/staff/site">
                  <span>PUBLIC WEBSITE</span>
                  <strong>Edit site content</strong>
                  <small>Save a draft and publish approved content ↗</small>
                </Link>
              )}
            </div>
            <p className="auth-warning">
              Routing, bookings, milestones, shipment documents, customer
              portal access, and email notifications are not implemented in
              this local preview.
            </p>
          </>
        ) : (
          <p aria-live="polite" className="auth-description" role="status">
            {message}
          </p>
        )}
      </section>
    </main>
  );
}
