import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StaffInquiryQuotesPage from "./quotes-client";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const inquiry = {
  id: "inquiry-id",
  name: "Alex Customer",
  email: "alex@example.test",
  company: "Example Logistics",
  message: "Move two containers.",
  customer: { id: "customer-id", name: "Example Logistics" },
};

function quote(
  status: "DRAFT" | "SENT" | "ACCEPTED" = "DRAFT",
  shipment: { id: string; createdAt: string } | null = null,
) {
  return {
    id: "quote-id",
    currency: "USD",
    status,
    deliveryMode: status === "DRAFT" ? null : "DEMO",
    validUntil: "2027-01-18T00:00:00.000Z",
    terms: "Subject to booking confirmation.",
    subtotal: "100.00",
    taxTotal: "5.00",
    total: "105.00",
    buyCost: null,
    markupPercent: null,
    providerOffer: null,
    sentAt: status === "DRAFT" ? null : "2026-12-19T12:00:00.000Z",
    decidedAt: status === "ACCEPTED" ? "2026-12-19T12:01:00.000Z" : null,
    createdAt: "2026-12-19T12:00:00.000Z",
    shipment,
    customer: { id: "customer-id", name: "Example Logistics" },
    lines: [
      {
        id: "line-id",
        description: "Ocean transport",
        quantity: "1",
        unit: "shipment",
        unitPrice: "100",
        lineTotal: "100",
      },
    ],
    taxes: [
      { id: "tax-id", label: "Service tax", rate: "5", amount: "5" },
    ],
  };
}

function emailPreview() {
  return {
    to: "alex@example.test",
    subject: "Freight quote QUOTE-ID from Transbest India",
    text: "Dear Alex Customer,\n\nTotal: USD 105.00",
    smtpConfigured: false,
  };
}

function providerOffer() {
  return {
    id: "provider-offer-id",
    providerName: "Blue Sea Shipping",
    reference: "BSS-202",
    currency: "USD" as const,
    buyTotal: "1000.00",
    validUntil: "2027-01-30T00:00:00.000Z",
    terms: null,
    createdAt: "2026-12-19T12:00:00.000Z",
  };
}

describe("staff inquiry quotes", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    router.replace.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates a manual quote and records sent and accepted decisions", async () => {
    fetchMock.mockImplementation(
      async (url: string, options?: RequestInit) => {
        if (url.endsWith("/api/staff/inquiries") && !options?.method) {
          return { ok: true, json: async () => [inquiry] };
        }
        if (url.endsWith("/provider-offers") && !options?.method) {
          return { ok: true, json: async () => [] };
        }
        if (url.endsWith("/quotes") && options?.method === "POST") {
          return { ok: true, json: async () => quote() };
        }
        if (url.endsWith("/quotes") && !options?.method) {
          return { ok: true, json: async () => [] };
        }
        if (url.endsWith("/email-preview") && !options?.method) {
          return { ok: true, json: async () => emailPreview() };
        }
        if (url.endsWith("/send-demo") && options?.method === "POST") {
          return { ok: true, json: async () => quote("SENT") };
        }
        if (url.endsWith("/status") && options?.method === "PATCH") {
          const body = JSON.parse(String(options.body)) as {
            status: "SENT" | "ACCEPTED";
          };
          return { ok: true, json: async () => quote(body.status) };
        }
        if (url.endsWith("/shipment") && options?.method === "POST") {
          return {
            ok: true,
            json: async () => ({
              id: "shipment-id",
              createdAt: "2026-12-19T12:02:00.000Z",
            }),
          };
        }
        return { ok: false };
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffInquiryQuotesPage inquiryId="inquiry-id" />);
    expect(await screen.findByText("Quotes for Example Logistics")).toBeInTheDocument();

    fireEvent.change(await screen.findByLabelText("Description"), {
      target: { value: "Ocean transport" },
    });
    fireEvent.change(screen.getByLabelText("Unit price (USD)"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add tax line" }));
    fireEvent.change(await screen.findByLabelText("Tax label"), {
      target: { value: "Service tax" },
    });
    fireEvent.change(screen.getByLabelText("Rate (%)"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft quote" }));

    expect(await screen.findByText("Draft quote created.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        "/api/staff/inquiries/inquiry-id/quotes",
      ),
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"currency":"USD"'),
      }),
    );
    const createRequest = fetchMock.mock.calls.find(
      (call) =>
        call[1]?.method === "POST" &&
        String(call[0]).endsWith("/api/staff/inquiries/inquiry-id/quotes"),
    );
    expect(JSON.parse(String(createRequest?.[1]?.body))).toMatchObject({
      currency: "USD",
      lines: [
        {
          description: "Ocean transport",
          quantity: 1,
          unit: "shipment",
          unitPrice: 100,
        },
      ],
      taxes: [{ label: "Service tax", rate: 5 }],
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Preview send message" }),
    );
    const preview = await screen.findByRole("region", {
      name: "Customer email preview",
    });
    expect(preview).toHaveTextContent("Dear Alex Customer,");
    expect(preview).toHaveTextContent(
      "SMTP is not configured. Configure it to enable email delivery.",
    );
    expect(screen.getByRole("button", { name: "Send email" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Send email" }));
    expect(
      await screen.findByText(
        "SMTP is not configured. No email was sent; configure SMTP to enable delivery.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Mark sent (demo only)" }),
    );
    expect(await screen.findByText(/SENT · Valid until/)).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Demo only — this quote was marked sent without delivering an email.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View email message" }));
    const sentPreview = await screen.findByRole("region", {
      name: "Customer email preview",
    });
    expect(sentPreview).toHaveTextContent("Dear Alex Customer,");
    expect(sentPreview).toHaveTextContent(
      "Demo only — this message was not delivered. Configure SMTP to enable Send email.",
    );
    expect(screen.getByRole("button", { name: "Send email" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Send email" }));
    expect(
      await screen.findByText(
        "SMTP is not configured. No email was sent; configure SMTP to enable delivery.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark sent (demo only)" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    fireEvent.click(screen.getByRole("button", { name: "Record accepted" }));
    expect(await screen.findByText(/ACCEPTED · Valid until/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View email message" }));
    const acceptedPreview = await screen.findByRole("region", {
      name: "Customer email preview",
    });
    expect(acceptedPreview).toHaveTextContent("Dear Alex Customer,");
    expect(screen.getByRole("button", { name: "Send email" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Create shipment/job" }),
    );
    expect(
      await screen.findByText(
        "Shipment job shipment-id is linked to this quote.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View shipment job" }),
    ).toHaveAttribute("href", "/staff/shipments");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/staff/quotes/quote-id/shipment"),
      expect.objectContaining({ method: "POST" }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(10));
  });

  it("compares provider offers and creates and emails a marked-up quote", async () => {
    fetchMock.mockImplementation(
      async (url: string, options?: RequestInit) => {
        if (url.endsWith("/api/staff/inquiries") && !options?.method) {
          return { ok: true, json: async () => [inquiry] };
        }
        if (url.endsWith("/quotes") && !options?.method) {
          return { ok: true, json: async () => [] };
        }
        if (url.endsWith("/provider-offers") && !options?.method) {
          return { ok: true, json: async () => [] };
        }
        if (url.endsWith("/provider-offers") && options?.method === "POST") {
          return { ok: true, json: async () => providerOffer() };
        }
        if (
          url.endsWith("/quotes/from-provider-offer") &&
          options?.method === "POST"
        ) {
          return {
            ok: true,
            json: async () => ({
              ...quote(),
              subtotal: "1150.00",
              taxTotal: "0.00",
              total: "1150.00",
              buyCost: "1000.00",
              markupPercent: "15",
              providerOffer: {
                id: "provider-offer-id",
                providerName: "Blue Sea Shipping",
                reference: "BSS-202",
                currency: "USD",
                buyTotal: "1000.00",
                validUntil: "2027-01-30T00:00:00.000Z",
              },
            }),
          };
        }
        if (url.endsWith("/email-preview") && !options?.method) {
          return { ok: true, json: async () => emailPreview() };
        }
        if (url.endsWith("/send-demo") && options?.method === "POST") {
          return { ok: true, json: async () => quote("SENT") };
        }
        return { ok: false };
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffInquiryQuotesPage inquiryId="inquiry-id" />);
    expect(await screen.findByText("Quotes for Example Logistics")).toBeInTheDocument();

    fireEvent.change(await screen.findByLabelText("Provider name"), {
      target: { value: "Blue Sea Shipping" },
    });
    fireEvent.change(screen.getByLabelText("Total buy cost (USD)"), {
      target: { value: "1000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save provider offer" }));
    expect(await screen.findByText(/Blue Sea Shipping/)).toBeInTheDocument();
    expect(screen.getByText(/Buy \$1,000\.00/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Markup (% of buy cost)"), {
      target: { value: "15" },
    });
    expect(
      screen.getByText(/Customer sell price before tax: \$1,150\.00/),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Create customer quote" }),
    );
    expect(
      await screen.findByText("Marked-up customer quote created as a draft."),
    ).toBeInTheDocument();
    const createRequest = fetchMock.mock.calls.find(
      (call) =>
        call[1]?.method === "POST" &&
        String(call[0]).endsWith("/quotes/from-provider-offer"),
    );
    expect(JSON.parse(String(createRequest?.[1]?.body))).toMatchObject({
      providerOfferId: "provider-offer-id",
      description: "Freight service",
      markupPercent: 15,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Preview send message" }),
    );
    const preview = await screen.findByRole("region", {
      name: "Customer email preview",
    });
    expect(preview).toHaveTextContent("Total: USD 105.00");
    fireEvent.click(
      screen.getByRole("button", { name: "Mark sent (demo only)" }),
    );
    expect(
      await screen.findByText("Marked sent for demo only. No email was delivered."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Demo only — this quote was marked sent without delivering an email.",
      ),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/staff/quotes/quote-id/send-demo"),
      expect.objectContaining({ method: "POST" }),
    );
    expect(
      fetchMock.mock.calls.some((call) =>
        String(call[0]).endsWith("/api/staff/quotes/quote-id/send"),
      ),
    ).toBe(false);
  });
});
