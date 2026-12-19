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
  customer: {
    id: string;
    name: string;
  } | null;
}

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

function isStaffInquiry(value: unknown): value is StaffInquiry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const inquiry = value as Partial<StaffInquiry>;
  const customer = inquiry.customer;
  return (
    typeof inquiry.id === "string" &&
    typeof inquiry.name === "string" &&
    typeof inquiry.email === "string" &&
    (typeof inquiry.company === "string" || inquiry.company === null) &&
    (typeof inquiry.service === "string" || inquiry.service === null) &&
    typeof inquiry.message === "string" &&
    typeof inquiry.status === "string" &&
    STATUSES.includes(inquiry.status as InquiryStatus) &&
    typeof inquiry.createdAt === "string" &&
    (customer === null ||
      (typeof customer === "object" &&
        typeof customer.id === "string" &&
        typeof customer.name === "string"))
  );
}

export default function StaffInquiriesPage() {
  const router = useRouter();
  const [inquiries, setInquiries] = useState<StaffInquiry[]>([]);
  const [customers, setCustomers] = useState<StaffCustomer[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<
    Record<string, string>
  >({});
  const [message, setMessage] = useState("Loading inquiries…");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadInquiries() {
      try {
        const [inquiriesResponse, customersResponse] = await Promise.all([
          fetch(`${API_URL}/api/staff/inquiries`, {
            credentials: "include",
            signal: controller.signal,
          }),
          fetch(`${API_URL}/api/staff/customers`, {
            credentials: "include",
            signal: controller.signal,
          }),
        ]);
        if (
          inquiriesResponse.status === 401 ||
          customersResponse.status === 401
        ) {
          router.replace("/staff/login");
          return;
        }
        if (!inquiriesResponse.ok || !customersResponse.ok) {
          setMessage("Could not load inquiries or customers from the local API.");
          return;
        }
        const [inquiriesBody, customersBody]: [unknown, unknown] =
          await Promise.all([inquiriesResponse.json(), customersResponse.json()]);
        if (
          !Array.isArray(inquiriesBody) ||
          !inquiriesBody.every(isStaffInquiry) ||
          !Array.isArray(customersBody) ||
          !customersBody.every(isStaffCustomer)
        ) {
          setMessage("The API returned invalid inquiry or customer data.");
          return;
        }
        setInquiries(inquiriesBody);
        setCustomers(customersBody);
        setMessage(inquiriesBody.length === 0 ? "No inquiries yet." : "");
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

  async function linkCustomer(inquiryId: string) {
    const customerId = selectedCustomerIds[inquiryId];
    if (!customerId) {
      return;
    }
    setBusyId(inquiryId);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/customer`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerId }),
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The customer could not be linked to this inquiry.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffCustomer(body)) {
        setMessage("The API returned invalid customer data.");
        return;
      }
      setInquiries((current) =>
        current.map((inquiry) =>
          inquiry.id === inquiryId
            ? { ...inquiry, customer: { id: body.id, name: body.name } }
            : inquiry,
        ),
      );
      setMessage(`Linked ${body.name} to the inquiry.`);
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusyId(null);
    }
  }

  async function createCustomerFromInquiry(inquiryId: string) {
    setBusyId(inquiryId);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/customer`,
        {
          method: "POST",
          credentials: "include",
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("A customer could not be created from this inquiry.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffCustomer(body)) {
        setMessage("The API returned invalid customer data.");
        return;
      }
      const customer = {
        id: body.id,
        name: body.name,
        contactName: body.contactName,
        email: body.email,
        createdAt: body.createdAt,
      };
      setCustomers((current) =>
        current.some((existing) => existing.id === customer.id)
          ? current
          : [...current, customer].sort((first, second) =>
              first.name.localeCompare(second.name),
            ),
      );
      setSelectedCustomerIds((current) => ({
        ...current,
        [inquiryId]: customer.id,
      }));
      setInquiries((current) =>
        current.map((inquiry) =>
          inquiry.id === inquiryId
            ? { ...inquiry, customer: { id: customer.id, name: customer.name } }
            : inquiry,
        ),
      );
      setMessage(`Created customer ${customer.name} from the inquiry.`);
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
        <p>
          <Link className="text-button" href="/staff/customers">
            Manage customers
          </Link>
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
                <div className="customer-control">
                  <label className="status-control">
                    Customer
                    <select
                      onChange={(event) =>
                        setSelectedCustomerIds((current) => ({
                          ...current,
                          [inquiry.id]: event.target.value,
                        }))
                      }
                      value={
                        selectedCustomerIds[inquiry.id] ??
                        inquiry.customer?.id ??
                        ""
                      }
                    >
                      <option value="">Select a customer</option>
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="button-publish"
                    disabled={
                      busyId === inquiry.id ||
                      !selectedCustomerIds[inquiry.id] ||
                      selectedCustomerIds[inquiry.id] === inquiry.customer?.id
                    }
                    onClick={() => void linkCustomer(inquiry.id)}
                    type="button"
                  >
                    Link customer
                  </button>
                  {!inquiry.customer && (
                    <button
                      className="button-publish"
                      disabled={busyId === inquiry.id}
                      onClick={() => void createCustomerFromInquiry(inquiry.id)}
                      type="button"
                    >
                      Create customer from inquiry
                    </button>
                  )}
                  {inquiry.customer && (
                    <>
                      <p className="inquiry-meta">
                        Linked customer: {inquiry.customer.name}
                      </p>
                      <Link
                        className="text-button"
                        href={`/staff/inquiries/${encodeURIComponent(inquiry.id)}/quotes`}
                      >
                        View quotes
                      </Link>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
