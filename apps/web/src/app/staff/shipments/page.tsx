"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const CURRENCIES = ["INR", "USD"] as const;

type Currency = (typeof CURRENCIES)[number];

interface StaffShipment {
  id: string;
  createdAt: string;
  quote: {
    id: string;
    currency: Currency;
    total: string;
    inquiry: {
      id: string;
      name: string;
      company: string | null;
    };
    customer: { id: string; name: string };
  };
}

function isStaffShipment(value: unknown): value is StaffShipment {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const shipment = value as Partial<StaffShipment>;
  const quote = shipment.quote;
  return (
    typeof shipment.id === "string" &&
    typeof shipment.createdAt === "string" &&
    typeof quote === "object" &&
    quote !== null &&
    typeof quote.id === "string" &&
    typeof quote.currency === "string" &&
    CURRENCIES.includes(quote.currency as Currency) &&
    typeof quote.total === "string" &&
    typeof quote.customer === "object" &&
    quote.customer !== null &&
    typeof quote.customer.id === "string" &&
    typeof quote.customer.name === "string" &&
    typeof quote.inquiry === "object" &&
    quote.inquiry !== null &&
    typeof quote.inquiry.id === "string" &&
    typeof quote.inquiry.name === "string" &&
    (typeof quote.inquiry.company === "string" ||
      quote.inquiry.company === null)
  );
}

export default function StaffShipmentsPage() {
  const router = useRouter();
  const [shipments, setShipments] = useState<StaffShipment[]>([]);
  const [message, setMessage] = useState("Loading shipment jobs…");

  useEffect(() => {
    const controller = new AbortController();

    async function loadShipments() {
      try {
        const response = await fetch(`${API_URL}/api/staff/shipments`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/staff/login");
          return;
        }
        if (!response.ok) {
          setMessage("Could not load shipment jobs from the local API.");
          return;
        }
        const body: unknown = await response.json();
        if (!Array.isArray(body) || !body.every(isStaffShipment)) {
          setMessage("The API returned invalid shipment data.");
          return;
        }
        setShipments(body);
        setMessage(body.length === 0 ? "No shipment jobs yet." : "");
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void loadShipments();
    return () => controller.abort();
  }, [router]);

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
        <Link className="text-button" href="/staff">
          Back to workspace
        </Link>
      </header>
      <section className="staff-workspace-panel">
        <p className="eyebrow">OPERATIONS</p>
        <h1>Shipment jobs</h1>
        <p className="auth-description">
          Jobs created from accepted quotes. Routing, bookings, and milestones
          are not part of this first conversion step.
        </p>
        <p aria-live="polite" className="staff-status" role="status">
          {message}
        </p>
        {shipments.length > 0 && (
          <div className="quote-list">
            {shipments.map((shipment) => (
              <article className="quote-card" key={shipment.id}>
                <header className="quote-card-header">
                  <div>
                    <h2>Shipment job {shipment.id}</h2>
                    <p>
                      Created {new Date(shipment.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    className="button-publish"
                    href={`/staff/inquiries/${encodeURIComponent(shipment.quote.inquiry.id)}/quotes`}
                  >
                    View accepted quote
                  </Link>
                </header>
                <p className="quote-total">
                  Customer: {shipment.quote.customer.name}
                </p>
                <p className="quote-total">
                  Accepted quote: {shipment.quote.currency}{" "}
                  {shipment.quote.total}
                </p>
                <p className="quote-terms">
                  Inquiry:{" "}
                  {shipment.quote.inquiry.company ||
                    shipment.quote.inquiry.name}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
