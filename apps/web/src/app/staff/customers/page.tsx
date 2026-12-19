"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface StaffCustomer {
  id: string;
  name: string;
  contactName: string;
  email: string;
  createdAt: string;
}

function isStaffCustomer(value: unknown): value is StaffCustomer {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const customer = value as Partial<StaffCustomer>;
  return (
    typeof customer.id === "string" &&
    typeof customer.name === "string" &&
    typeof customer.contactName === "string" &&
    typeof customer.email === "string" &&
    typeof customer.createdAt === "string"
  );
}

export default function StaffCustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Loading customers…");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCustomers() {
      try {
        const response = await fetch(`${API_URL}/api/staff/customers`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/staff/login");
          return;
        }
        if (!response.ok) {
          setMessage("Could not load customers from the local API.");
          return;
        }
        const body: unknown = await response.json();
        if (!Array.isArray(body) || !body.every(isStaffCustomer)) {
          setMessage("The API returned invalid customer data.");
          return;
        }
        setCustomers(body);
        setMessage(body.length === 0 ? "No customers yet." : "");
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void loadCustomers();
    return () => controller.abort();
  }, [router]);

  async function createCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/staff/customers`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contactName, email }),
      });
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("Customer could not be created. Check the details and retry.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffCustomer(body)) {
        setMessage("The API returned invalid customer data.");
        return;
      }
      setCustomers((current) =>
        [...current, body].sort((first, second) =>
          first.name.localeCompare(second.name),
        ),
      );
      setName("");
      setContactName("");
      setEmail("");
      setMessage("Customer created.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="staff-workspace">
      <header className="staff-header">
        <Link className="brand" href="/staff">
          <span className="brand-mark">T</span>
          <span className="brand-name">
            TRANSBEST
            <small>STAFF WORKSPACE</small>
          </span>
        </Link>
        <Link className="text-button" href="/staff/inquiries">
          Back to inquiries
        </Link>
      </header>
      <section className="staff-workspace-panel">
        <p className="eyebrow">CUSTOMER DIRECTORY</p>
        <h1>Customers</h1>
        <p className="auth-description">
          Customer records are visible to staff in your company only.
        </p>
        <p aria-live="polite" className="staff-status" role="status">
          {message}
        </p>
        <form className="staff-editor" onSubmit={createCustomer}>
          <fieldset>
            <legend>Add a customer</legend>
            <div className="editor-grid">
              <label>
                Customer or company name
                <input
                  autoComplete="organization"
                  maxLength={160}
                  onChange={(event) => setName(event.target.value)}
                  required
                  value={name}
                />
              </label>
              <label>
                Primary contact
                <input
                  autoComplete="name"
                  maxLength={120}
                  onChange={(event) => setContactName(event.target.value)}
                  required
                  value={contactName}
                />
              </label>
              <label className="editor-full">
                Contact email
                <input
                  autoComplete="email"
                  maxLength={254}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
            </div>
          </fieldset>
          <div className="staff-editor-actions">
            <button className="button-publish" disabled={saving} type="submit">
              {saving ? "Creating…" : "Create customer"}
            </button>
          </div>
        </form>
        {customers.length > 0 && (
          <div aria-label="Customers" className="customer-list">
            {customers.map((customer) => (
              <article className="customer-card" key={customer.id}>
                <h2>{customer.name}</h2>
                <p>{customer.contactName}</p>
                <a href={`mailto:${customer.email}`}>{customer.email}</a>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
