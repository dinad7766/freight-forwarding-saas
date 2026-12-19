"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "DECLINED"] as const;
const CURRENCIES = ["INR", "USD"] as const;

type QuoteStatus = (typeof QUOTE_STATUSES)[number];
type QuoteCurrency = (typeof CURRENCIES)[number];
type QuoteDeliveryMode = "SMTP" | "DEMO";

interface StaffInquiry {
  id: string;
  name: string;
  email: string;
  company: string | null;
  message: string;
  customer: { id: string; name: string } | null;
}

interface QuoteLine {
  id: string;
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  lineTotal: string;
}

interface QuoteTaxLine {
  id: string;
  label: string;
  rate: string;
  amount: string;
}

interface StaffProviderOffer {
  id: string;
  providerName: string;
  reference: string | null;
  currency: QuoteCurrency;
  buyTotal: string;
  validUntil: string | null;
  terms: string | null;
  createdAt: string;
}

interface StaffShipment {
  id: string;
  createdAt: string;
}

interface StaffQuote {
  id: string;
  currency: QuoteCurrency;
  status: QuoteStatus;
  deliveryMode: QuoteDeliveryMode | null;
  validUntil: string;
  terms: string | null;
  subtotal: string;
  taxTotal: string;
  total: string;
  buyCost: string | null;
  markupPercent: string | null;
  providerOffer: Pick<
    StaffProviderOffer,
    "id" | "providerName" | "reference" | "currency" | "buyTotal" | "validUntil"
  > | null;
  sentAt: string | null;
  decidedAt: string | null;
  createdAt: string;
  shipment: StaffShipment | null;
  customer: { id: string; name: string };
  lines: QuoteLine[];
  taxes: QuoteTaxLine[];
}

interface CustomerEmailPreview {
  to: string;
  subject: string;
  text: string;
  smtpConfigured: boolean;
}

interface ActiveEmailPreview extends CustomerEmailPreview {
  quoteId: string;
}

interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  unit: string;
  unitPrice: string;
}

interface DraftTax {
  key: number;
  label: string;
  rate: string;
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
    typeof inquiry.message === "string" &&
    (customer === null ||
      (typeof customer === "object" &&
        typeof customer.id === "string" &&
        typeof customer.name === "string"))
  );
}

function isStaffQuote(value: unknown): value is StaffQuote {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const quote = value as Partial<StaffQuote>;
  return (
    typeof quote.id === "string" &&
    typeof quote.currency === "string" &&
    CURRENCIES.includes(quote.currency as QuoteCurrency) &&
    typeof quote.status === "string" &&
    QUOTE_STATUSES.includes(quote.status as QuoteStatus) &&
    (quote.deliveryMode === null ||
      quote.deliveryMode === "SMTP" ||
      quote.deliveryMode === "DEMO") &&
    typeof quote.validUntil === "string" &&
    (typeof quote.terms === "string" || quote.terms === null) &&
    typeof quote.subtotal === "string" &&
    typeof quote.taxTotal === "string" &&
    typeof quote.total === "string" &&
    (typeof quote.buyCost === "string" || quote.buyCost === null) &&
    (typeof quote.markupPercent === "string" ||
      quote.markupPercent === null) &&
    (quote.providerOffer === null ||
      (typeof quote.providerOffer === "object" &&
        typeof quote.providerOffer.id === "string" &&
        typeof quote.providerOffer.providerName === "string" &&
        (typeof quote.providerOffer.reference === "string" ||
          quote.providerOffer.reference === null) &&
        typeof quote.providerOffer.currency === "string" &&
        CURRENCIES.includes(quote.providerOffer.currency as QuoteCurrency) &&
        typeof quote.providerOffer.buyTotal === "string" &&
        (typeof quote.providerOffer.validUntil === "string" ||
          quote.providerOffer.validUntil === null))) &&
    (typeof quote.sentAt === "string" || quote.sentAt === null) &&
    (typeof quote.decidedAt === "string" || quote.decidedAt === null) &&
    typeof quote.createdAt === "string" &&
    (quote.shipment === null ||
      (typeof quote.shipment === "object" &&
        typeof quote.shipment.id === "string" &&
        typeof quote.shipment.createdAt === "string")) &&
    typeof quote.customer === "object" &&
    quote.customer !== null &&
    typeof quote.customer.id === "string" &&
    typeof quote.customer.name === "string" &&
    Array.isArray(quote.lines) &&
    quote.lines.every(
      (line) =>
        typeof line.id === "string" &&
        typeof line.description === "string" &&
        typeof line.quantity === "string" &&
        typeof line.unit === "string" &&
        typeof line.unitPrice === "string" &&
        typeof line.lineTotal === "string",
    ) &&
    Array.isArray(quote.taxes) &&
    quote.taxes.every(
      (tax) =>
        typeof tax.id === "string" &&
        typeof tax.label === "string" &&
        typeof tax.rate === "string" &&
        typeof tax.amount === "string",
    )
  );
}

function isCustomerEmailPreview(
  value: unknown,
): value is CustomerEmailPreview {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const preview = value as Partial<CustomerEmailPreview>;
  return (
    typeof preview.to === "string" &&
    typeof preview.subject === "string" &&
    typeof preview.text === "string" &&
    typeof preview.smtpConfigured === "boolean"
  );
}

function isStaffProviderOffer(value: unknown): value is StaffProviderOffer {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const offer = value as Partial<StaffProviderOffer>;
  return (
    typeof offer.id === "string" &&
    typeof offer.providerName === "string" &&
    (typeof offer.reference === "string" || offer.reference === null) &&
    typeof offer.currency === "string" &&
    CURRENCIES.includes(offer.currency as QuoteCurrency) &&
    typeof offer.buyTotal === "string" &&
    (typeof offer.validUntil === "string" || offer.validUntil === null) &&
    (typeof offer.terms === "string" || offer.terms === null) &&
    typeof offer.createdAt === "string"
  );
}

function isStaffShipment(value: unknown): value is StaffShipment {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "createdAt" in value &&
    typeof value.createdAt === "string"
  );
}

function dateAfterDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatAmount(amount: string, currency: QuoteCurrency): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(Number(amount));
}

export default function StaffInquiryQuotesPage({
  inquiryId,
}: {
  inquiryId: string;
}) {
  const router = useRouter();
  const nextLineKey = useRef(2);
  const nextTaxKey = useRef(1);
  const [inquiry, setInquiry] = useState<StaffInquiry | null>(null);
  const [quotes, setQuotes] = useState<StaffQuote[]>([]);
  const [emailPreview, setEmailPreview] =
    useState<ActiveEmailPreview | null>(null);
  const [providerOffers, setProviderOffers] = useState<StaffProviderOffer[]>([]);
  const [providerName, setProviderName] = useState("");
  const [providerReference, setProviderReference] = useState("");
  const [providerCurrency, setProviderCurrency] =
    useState<QuoteCurrency>("USD");
  const [providerBuyTotal, setProviderBuyTotal] = useState("");
  const [providerValidUntil, setProviderValidUntil] = useState("");
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [markupPercent, setMarkupPercent] = useState("10");
  const [offerDescription, setOfferDescription] = useState("Freight service");
  const [currency, setCurrency] = useState<QuoteCurrency>("USD");
  const [validUntil, setValidUntil] = useState(() => dateAfterDays(30));
  const [terms, setTerms] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([
    {
      key: 1,
      description: "",
      quantity: "1",
      unit: "shipment",
      unitPrice: "",
    },
  ]);
  const [taxes, setTaxes] = useState<DraftTax[]>([]);
  const [message, setMessage] = useState("Loading inquiry and quotes…");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const [inquiriesResponse, quotesResponse, offersResponse] = await Promise.all([
          fetch(`${API_URL}/api/staff/inquiries`, {
            credentials: "include",
            signal: controller.signal,
          }),
          fetch(
            `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/quotes`,
            {
              credentials: "include",
              signal: controller.signal,
            },
          ),
          fetch(
            `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/provider-offers`,
            {
              credentials: "include",
              signal: controller.signal,
            },
          ),
        ]);
        if (
          inquiriesResponse.status === 401 ||
          quotesResponse.status === 401 ||
          offersResponse.status === 401
        ) {
          router.replace("/staff/login");
          return;
        }
        if (!inquiriesResponse.ok || !quotesResponse.ok || !offersResponse.ok) {
          setMessage("Could not load this inquiry, offers, or quotes.");
          return;
        }
        const [inquiriesBody, quotesBody, offersBody]: [unknown, unknown, unknown] =
          await Promise.all([
            inquiriesResponse.json(),
            quotesResponse.json(),
            offersResponse.json(),
          ]);
        if (
          !Array.isArray(inquiriesBody) ||
          !inquiriesBody.every(isStaffInquiry) ||
          !Array.isArray(quotesBody) ||
          !quotesBody.every(isStaffQuote) ||
          !Array.isArray(offersBody) ||
          !offersBody.every(isStaffProviderOffer)
        ) {
          setMessage("The API returned invalid inquiry, offer, or quote data.");
          return;
        }
        const selectedInquiry = inquiriesBody.find(
          (item: StaffInquiry) => item.id === inquiryId,
        );
        if (!selectedInquiry) {
          setMessage("This inquiry is not available in your company inbox.");
          return;
        }
        setInquiry(selectedInquiry);
        setQuotes(quotesBody);
        setProviderOffers(offersBody);
        setSelectedOfferId(offersBody[0]?.id ?? "");
        setMessage(
          selectedInquiry.customer
            ? quotesBody.length === 0
              ? "No quotes yet."
              : ""
            : "Link this inquiry to a customer before creating a quote.",
        );
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [inquiryId, router]);

  async function createQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/quotes`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currency,
            validUntil,
            terms,
            lines: lines.map((line) => ({
              description: line.description,
              quantity: Number(line.quantity),
              unit: line.unit,
              unitPrice: Number(line.unitPrice),
            })),
            taxes: taxes.map((tax) => ({
              label: tax.label,
              rate: Number(tax.rate),
            })),
          }),
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("Quote could not be created. Check the details and retry.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffQuote(body)) {
        setMessage("The API returned invalid quote data.");
        return;
      }
      setQuotes((current) => [body, ...current]);
      setMessage("Draft quote created.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function createProviderOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/provider-offers`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            providerName,
            reference: providerReference || undefined,
            currency: providerCurrency,
            buyTotal: Number(providerBuyTotal),
            validUntil: providerValidUntil || undefined,
          }),
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("Provider offer could not be saved. Check the details and retry.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffProviderOffer(body)) {
        setMessage("The API returned invalid provider offer data.");
        return;
      }
      setProviderOffers((current) => [body, ...current]);
      setSelectedOfferId(body.id);
      setProviderName("");
      setProviderReference("");
      setProviderBuyTotal("");
      setProviderValidUntil("");
      setMessage("Provider offer saved.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function createQuoteFromOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/inquiries/${encodeURIComponent(inquiryId)}/quotes/from-provider-offer`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            providerOfferId: selectedOfferId,
            description: offerDescription,
            markupPercent: Number(markupPercent),
          }),
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("Customer quote could not be created from this provider offer.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffQuote(body)) {
        setMessage("The API returned invalid quote data.");
        return;
      }
      setQuotes((current) => [body, ...current]);
      setMessage("Marked-up customer quote created as a draft.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function previewQuoteEmail(quoteId: string) {
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/quotes/${encodeURIComponent(quoteId)}/email-preview`,
        { credentials: "include" },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The customer email preview could not be loaded.");
        return;
      }
      const body: unknown = await response.json();
      if (!isCustomerEmailPreview(body)) {
        setMessage("The API returned invalid email preview data.");
        return;
      }
      setEmailPreview({ ...body, quoteId });
      setMessage("Email preview ready. No email has been sent.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function markQuoteSentAsDemo() {
    if (!emailPreview) {
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/quotes/${encodeURIComponent(emailPreview.quoteId)}/send-demo`,
        { method: "POST", credentials: "include" },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The quote could not be marked sent in demo mode.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffQuote(body)) {
        setMessage("The API returned invalid quote data.");
        return;
      }
      setQuotes((current) =>
        current.map((quote) => (quote.id === body.id ? body : quote)),
      );
      setEmailPreview(null);
      setMessage("Marked sent for demo only. No email was delivered.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function sendQuoteByEmail() {
    if (!emailPreview) {
      return;
    }
    if (!emailPreview.smtpConfigured) {
      setMessage(
        "SMTP is not configured. No email was sent; configure SMTP to enable delivery.",
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/quotes/${encodeURIComponent(emailPreview.quoteId)}/send`,
        { method: "POST", credentials: "include" },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The quote email could not be delivered; its status was not changed.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffQuote(body)) {
        setMessage("The API returned invalid quote data.");
        return;
      }
      setQuotes((current) =>
        current.map((quote) => (quote.id === body.id ? body : quote)),
      );
      setEmailPreview(null);
      setMessage("Quote emailed to the customer.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function updateQuoteStatus(
    quoteId: string,
    status: "ACCEPTED" | "DECLINED",
  ) {
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/quotes/${encodeURIComponent(quoteId)}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The quote status could not be updated.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffQuote(body)) {
        setMessage("The API returned invalid quote data.");
        return;
      }
      setQuotes((current) =>
        current.map((quote) => (quote.id === quoteId ? body : quote)),
      );
      setMessage(`Quote marked ${status.toLowerCase()}.`);
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function createShipment(quoteId: string) {
    setBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/staff/quotes/${encodeURIComponent(quoteId)}/shipment`,
        { method: "POST", credentials: "include" },
      );
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage("The shipment job could not be created from this quote.");
        return;
      }
      const body: unknown = await response.json();
      if (!isStaffShipment(body)) {
        setMessage("The API returned invalid shipment data.");
        return;
      }
      setQuotes((current) =>
        current.map((quote) =>
          quote.id === quoteId
            ? { ...quote, shipment: { id: body.id, createdAt: body.createdAt } }
            : quote,
        ),
      );
      setMessage("Shipment job created from the accepted quote.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  if (!inquiry) {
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
          <p aria-live="polite" className="staff-status" role="status">
            {message}
          </p>
        </section>
      </main>
    );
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
        <p className="eyebrow">CUSTOMER QUOTES</p>
        <h1>Quotes for {inquiry.company || inquiry.name}</h1>
        <p className="auth-description">
          Inquiry from {inquiry.name} · {inquiry.email}
          {inquiry.customer ? ` · Customer: ${inquiry.customer.name}` : ""}
        </p>
        <p className="auth-description">
          Compare provider buy offers, add a percentage markup, and preview the
          customer message. You can mark it sent for this demo without
          delivering email; configure SMTP later for real delivery.
        </p>
        <p aria-live="polite" className="staff-status" role="status">
          {message}
        </p>
        {inquiry.customer && (
          <>
            <form
              className="staff-editor quote-form"
              onSubmit={createProviderOffer}
            >
              <fieldset>
                <legend>Add a provider offer</legend>
                <div className="editor-grid">
                  <label>
                    Provider name
                    <input
                      maxLength={160}
                      onChange={(event) => setProviderName(event.target.value)}
                      required
                      value={providerName}
                    />
                  </label>
                  <label>
                    Provider reference
                    <input
                      maxLength={160}
                      onChange={(event) =>
                        setProviderReference(event.target.value)
                      }
                      value={providerReference}
                    />
                  </label>
                  <label>
                    Currency
                    <select
                      onChange={(event) =>
                        setProviderCurrency(event.target.value as QuoteCurrency)
                      }
                      value={providerCurrency}
                    >
                      {CURRENCIES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Total buy cost ({providerCurrency})
                    <input
                      min="0.01"
                      onChange={(event) =>
                        setProviderBuyTotal(event.target.value)
                      }
                      required
                      step="0.01"
                      type="number"
                      value={providerBuyTotal}
                    />
                  </label>
                  <label>
                    Offer valid until
                    <input
                      onChange={(event) =>
                        setProviderValidUntil(event.target.value)
                      }
                      type="date"
                      value={providerValidUntil}
                    />
                  </label>
                </div>
              </fieldset>
              <div className="staff-editor-actions">
                <button className="button-publish" disabled={busy} type="submit">
                  {busy ? "Saving…" : "Save provider offer"}
                </button>
              </div>
            </form>

            {providerOffers.length > 0 && (
              <section className="quote-list" aria-labelledby="provider-offers-heading">
                <h2 id="provider-offers-heading">Compare provider offers</h2>
                {providerOffers.map((offer) => (
                  <article className="quote-card" key={offer.id}>
                    <label>
                      <input
                        checked={selectedOfferId === offer.id}
                        name="selected-provider-offer"
                        onChange={() => setSelectedOfferId(offer.id)}
                        type="radio"
                        value={offer.id}
                      />{" "}
                      <strong>{offer.providerName}</strong>
                      {offer.reference ? ` · Ref ${offer.reference}` : ""} · Buy
                      {" "}
                      {formatAmount(offer.buyTotal, offer.currency)}
                      {offer.validUntil
                        ? ` · Valid until ${offer.validUntil.slice(0, 10)}`
                        : " · No expiry recorded"}
                    </label>
                  </article>
                ))}
                <form
                  className="staff-editor quote-form"
                  onSubmit={createQuoteFromOffer}
                >
                  <fieldset>
                    <legend>Create a marked-up customer quote</legend>
                    <p className="auth-description">
                      The customer quote uses the selected offer&apos;s
                      currency; currency conversion is not applied.
                    </p>
                    <div className="editor-grid">
                      <label className="editor-full">
                        Customer quote description
                        <input
                          maxLength={200}
                          onChange={(event) =>
                            setOfferDescription(event.target.value)
                          }
                          required
                          value={offerDescription}
                        />
                      </label>
                      <label>
                        Markup (% of buy cost)
                        <input
                          max="999.9999"
                          min="0"
                          onChange={(event) =>
                            setMarkupPercent(event.target.value)
                          }
                          required
                          step="0.0001"
                          type="number"
                          value={markupPercent}
                        />
                      </label>
                    </div>
                    {providerOffers
                      .filter((offer) => offer.id === selectedOfferId)
                      .map((offer) => (
                        <p className="auth-description" key={offer.id}>
                          Customer sell price before tax:{" "}
                          {formatAmount(
                            (
                              Number(offer.buyTotal) *
                              (1 + Number(markupPercent || 0) / 100)
                            ).toFixed(2),
                            offer.currency,
                          )}
                        </p>
                      ))}
                  </fieldset>
                  <div className="staff-editor-actions">
                    <button
                      className="button-publish"
                      disabled={busy || !selectedOfferId}
                      type="submit"
                    >
                      {busy ? "Creating…" : "Create customer quote"}
                    </button>
                  </div>
                </form>
              </section>
            )}

          <form className="staff-editor quote-form" onSubmit={createQuote}>
            <fieldset>
              <legend>Create a manual quote</legend>
              <div className="editor-grid">
                <label>
                  Currency
                  <select
                    onChange={(event) =>
                      setCurrency(event.target.value as QuoteCurrency)
                    }
                    value={currency}
                  >
                    {CURRENCIES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Valid until
                  <input
                    onChange={(event) => setValidUntil(event.target.value)}
                    required
                    type="date"
                    value={validUntil}
                  />
                </label>
                <label className="editor-full">
                  Commercial terms
                  <textarea
                    maxLength={4000}
                    onChange={(event) => setTerms(event.target.value)}
                    rows={3}
                    value={terms}
                  />
                </label>
              </div>
              <div className="quote-lines">
                {lines.map((line, index) => (
                  <fieldset className="quote-line" key={line.key}>
                    <legend>Charge {index + 1}</legend>
                    <div className="quote-line-grid">
                      <label className="editor-full">
                        Description
                        <input
                          maxLength={200}
                          onChange={(event) =>
                            setLines((current) =>
                              current.map((item) =>
                                item.key === line.key
                                  ? { ...item, description: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          value={line.description}
                        />
                      </label>
                      <label>
                        Quantity
                        <input
                          min="0.0001"
                          onChange={(event) =>
                            setLines((current) =>
                              current.map((item) =>
                                item.key === line.key
                                  ? { ...item, quantity: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          step="0.0001"
                          type="number"
                          value={line.quantity}
                        />
                      </label>
                      <label>
                        Unit
                        <input
                          maxLength={40}
                          onChange={(event) =>
                            setLines((current) =>
                              current.map((item) =>
                                item.key === line.key
                                  ? { ...item, unit: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          value={line.unit}
                        />
                      </label>
                      <label>
                        Unit price ({currency})
                        <input
                          min="0"
                          onChange={(event) =>
                            setLines((current) =>
                              current.map((item) =>
                                item.key === line.key
                                  ? { ...item, unitPrice: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          step="0.01"
                          type="number"
                          value={line.unitPrice}
                        />
                      </label>
                    </div>
                    {lines.length > 1 && (
                      <button
                        className="text-button"
                        onClick={() =>
                          setLines((current) =>
                            current.filter((item) => item.key !== line.key),
                          )
                        }
                        type="button"
                      >
                        Remove charge
                      </button>
                    )}
                  </fieldset>
                ))}
                <button
                  className="text-button"
                  onClick={() =>
                    setLines((current) => [
                      ...current,
                      {
                        key: nextLineKey.current++,
                        description: "",
                        quantity: "1",
                        unit: "shipment",
                        unitPrice: "",
                      },
                    ])
                  }
                  type="button"
                >
                  Add charge
                </button>
              </div>
              <div className="quote-lines">
                <h2>Tax lines</h2>
                <p className="auth-description">
                  Enter tax rates confirmed by your finance team. Each rate is
                  calculated on the quote subtotal; this does not determine
                  statutory tax applicability.
                </p>
                {taxes.map((tax, index) => (
                  <fieldset className="quote-line" key={tax.key}>
                    <legend>Tax {index + 1}</legend>
                    <div className="quote-line-grid">
                      <label>
                        Tax label
                        <input
                          maxLength={120}
                          onChange={(event) =>
                            setTaxes((current) =>
                              current.map((item) =>
                                item.key === tax.key
                                  ? { ...item, label: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          value={tax.label}
                        />
                      </label>
                      <label>
                        Rate (%)
                        <input
                          max="100"
                          min="0"
                          onChange={(event) =>
                            setTaxes((current) =>
                              current.map((item) =>
                                item.key === tax.key
                                  ? { ...item, rate: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          required
                          step="0.0001"
                          type="number"
                          value={tax.rate}
                        />
                      </label>
                    </div>
                    <button
                      className="text-button"
                      onClick={() =>
                        setTaxes((current) =>
                          current.filter((item) => item.key !== tax.key),
                        )
                      }
                      type="button"
                    >
                      Remove tax
                    </button>
                  </fieldset>
                ))}
                <button
                  className="text-button"
                  onClick={() =>
                    setTaxes((current) => [
                      ...current,
                      { key: nextTaxKey.current++, label: "", rate: "" },
                    ])
                  }
                  type="button"
                >
                  Add tax line
                </button>
              </div>
            </fieldset>
            <div className="staff-editor-actions">
              <button className="button-publish" disabled={busy} type="submit">
                {busy ? "Creating…" : "Create draft quote"}
              </button>
            </div>
          </form>
          </>
        )}
        {quotes.length > 0 && (
          <div className="quote-list">
            <h2>Quote history</h2>
            {quotes.map((quote) => (
              <article className="quote-card" key={quote.id}>
                <header className="quote-card-header">
                  <div>
                    <h3>{formatAmount(quote.total, quote.currency)}</h3>
                    <p>
                      {quote.status} · Valid until{" "}
                      {quote.validUntil.slice(0, 10)}
                    </p>
                  </div>
                  <div className="quote-actions">
                    {(quote.status === "DRAFT" ||
                      quote.status === "SENT" ||
                      quote.status === "ACCEPTED") && (
                      <button
                        className="button-publish"
                        disabled={busy}
                        onClick={() => void previewQuoteEmail(quote.id)}
                        type="button"
                      >
                        {quote.status === "DRAFT"
                          ? "Preview send message"
                          : "View email message"}
                      </button>
                    )}
                    {quote.status === "SENT" && (
                      <>
                        <button
                          className="button-publish"
                          disabled={busy}
                          onClick={() =>
                            void updateQuoteStatus(quote.id, "ACCEPTED")
                          }
                          type="button"
                        >
                          Record accepted
                        </button>
                        <button
                          className="button-publish"
                          disabled={busy}
                          onClick={() =>
                            void updateQuoteStatus(quote.id, "DECLINED")
                          }
                          type="button"
                        >
                          Record declined
                        </button>
                      </>
                    )}
                    {quote.status === "ACCEPTED" &&
                      (quote.shipment ? (
                        <Link className="button-publish" href="/staff/shipments">
                          View shipment job
                        </Link>
                      ) : (
                        <button
                          className="button-publish"
                          disabled={busy}
                          onClick={() => void createShipment(quote.id)}
                          type="button"
                        >
                          Create shipment/job
                        </button>
                      ))}
                  </div>
                </header>
                {emailPreview?.quoteId === quote.id && (
                  <section
                    aria-labelledby={`email-preview-${quote.id}`}
                    className="quote-email-preview"
                  >
                    <h4 id={`email-preview-${quote.id}`}>
                      Customer email preview
                    </h4>
                    <p>
                      <strong>To:</strong> {emailPreview.to}
                    </p>
                    <p>
                      <strong>Subject:</strong> {emailPreview.subject}
                    </p>
                    <pre>{emailPreview.text}</pre>
                    <p className="quote-terms">
                      {quote.status === "SENT" ||
                      quote.status === "ACCEPTED"
                        ? quote.deliveryMode === "DEMO"
                          ? emailPreview.smtpConfigured
                            ? "Demo only — this message was not delivered. Send it via SMTP when ready."
                            : "Demo only — this message was not delivered. Configure SMTP to enable Send email."
                          : "This message was delivered via SMTP."
                        : emailPreview.smtpConfigured
                          ? "SMTP is configured. You can send this email or mark it sent for demo only."
                          : "SMTP is not configured. Configure it to enable email delivery."}
                    </p>
                    <div className="quote-actions">
                      <button
                        className="text-button"
                        disabled={busy}
                        onClick={() => setEmailPreview(null)}
                        type="button"
                      >
                        Close preview
                      </button>
                      {(quote.status === "DRAFT" ||
                        ((quote.status === "SENT" ||
                          quote.status === "ACCEPTED") &&
                          quote.deliveryMode === "DEMO")) && (
                        <button
                          className="button-publish"
                          disabled={busy}
                          onClick={() => void sendQuoteByEmail()}
                          type="button"
                        >
                          Send email
                        </button>
                      )}
                      {quote.status === "DRAFT" && (
                        <button
                          className="button-publish"
                          disabled={busy}
                          onClick={() => void markQuoteSentAsDemo()}
                          type="button"
                        >
                          Mark sent (demo only)
                        </button>
                      )}
                    </div>
                  </section>
                )}
                {quote.deliveryMode === "DEMO" && (
                  <p className="quote-terms">
                    Demo only — this quote was marked sent without delivering
                    an email.
                  </p>
                )}
                {quote.deliveryMode === "SMTP" && (
                  <p className="quote-terms">Email delivered via SMTP.</p>
                )}
                <ul className="quote-detail-list">
                  {quote.lines.map((line) => (
                    <li key={line.id}>
                      {line.description}: {line.quantity} {line.unit} ×{" "}
                      {formatAmount(line.unitPrice, quote.currency)} ={" "}
                      {formatAmount(line.lineTotal, quote.currency)}
                    </li>
                  ))}
                </ul>
                {quote.taxes.map((tax) => (
                  <p className="quote-tax" key={tax.id}>
                    {tax.label} ({tax.rate}%):{" "}
                    {formatAmount(tax.amount, quote.currency)}
                  </p>
                ))}
                {quote.providerOffer && quote.buyCost !== null && (
                  <p className="quote-terms">
                    Internal provider cost:{" "}
                    {formatAmount(quote.buyCost, quote.currency)} · Markup:{" "}
                    {quote.markupPercent}%
                    {` · ${quote.providerOffer.providerName}`}
                  </p>
                )}
                <p className="quote-total">
                  Subtotal {formatAmount(quote.subtotal, quote.currency)} · Tax{" "}
                  {formatAmount(quote.taxTotal, quote.currency)} · Total{" "}
                  {formatAmount(quote.total, quote.currency)}
                </p>
                {quote.terms && (
                  <p className="quote-terms">{quote.terms}</p>
                )}
                {quote.shipment && (
                  <p className="quote-terms">
                    Shipment job {quote.shipment.id} is linked to this quote.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
