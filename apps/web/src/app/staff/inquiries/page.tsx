"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "QUOTED", "CLOSED"] as const;
type InquiryStatus = (typeof STATUSES)[number];

interface StaffInquiry {
  id: string;
  name: string;
  email: string;
  company: string | null;
  service: string | null;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

function isStaffInquiry(value: unknown): value is StaffInquiry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const inquiry = value as Partial<StaffInquiry>;
  return (
    typeof inquiry.id === "string" &&
    typeof inquiry.name === "string" &&
    typeof inquiry.email === "string" &&
    (typeof inquiry.company === "string" || inquiry.company === null) &&
    (typeof inquiry.service === "string" || inquiry.service === null) &&
    typeof inquiry.message === "string" &&
    typeof inquiry.status === "string" &&
    STATUSES.includes(inquiry.status as InquiryStatus) &&
    typeof inquiry.createdAt === "string"
  );
}

export default function StaffInquiriesPage() {
  const router = useRouter();
  const [inquiries, setInquiries] = useState<StaffInquiry[]>([]);
  const [message, setMessage] = useState("Loading inquiries…");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadInquiries() {
      try {
        const response = await fetch(`${API_URL}/api/staff/inquiries`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/staff/login");
          return;
        }
        if (!response.ok) {
          setMessage("Could not load inquiries from the local API.");
          return;
        }
        const body: unknown = await response.json();
        if (!Array.isArray(body) || !body.every(isStaffInquiry)) {
          setMessage("The API returned invalid inquiry data.");
          return;
        }
        setInquiries(body);
        setMessage(body.length === 0 ? "No inquiries yet." : "");
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void loadInquiries();
    return () => controller.abort();
  }, [router]);

  async function updateStatus(inquiryId: string, status: InquiryStatus) {
    setBusyId(inquiryId);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      if (!response.ok) {
        setMessage("The inquiry status could not be updated.");
        return;
      }
      setInquiries((current) =>
        current.map((inquiry) =>
          inquiry.id === inquiryId ? { ...inquiry, status } : inquiry,
        ),
      );
      setMessage("Inquiry status updated.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusyId(null);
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
        <Link className="text-button" href="/staff">
          Back to dashboard
        </Link>
      </header>
      <section className="staff-workspace-panel">
        <p className="eyebrow">INQUIRY INBOX</p>
        <h1>Website inquiries</h1>
        <p className="auth-description">
          Recent inquiries for your company. Status changes are visible only to
          staff; this local demo does not send notifications.
        </p>
        <p aria-live="polite" className="staff-status" role="status">
          {message}
        </p>
        {inquiries.length > 0 && (
          <div className="inquiry-list">
            {inquiries.map((inquiry) => (
              <article className="inquiry-card" key={inquiry.id}>
                <div className="inquiry-card-header">
                  <div>
                    <h2>{inquiry.name}</h2>
                    <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                  </div>
                  <label className="status-control">
                    Status
                    <select
                      disabled={busyId === inquiry.id}
                      onChange={(event) =>
                        void updateStatus(
                          inquiry.id,
                          event.target.value as InquiryStatus,
                        )
                      }
                      value={inquiry.status}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="inquiry-meta">
                  {inquiry.company || "Company not provided"}
                  {inquiry.service ? ` · ${inquiry.service}` : ""}
                  {" · "}
                  {new Date(inquiry.createdAt).toLocaleString()}
                </p>
                <p className="inquiry-message">{inquiry.message}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
