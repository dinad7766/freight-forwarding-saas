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
    validUntil: "2027-01-18T00:00:00.000Z",
    terms: "Subject to booking confirmation.",
    subtotal: "100.00",
    taxTotal: "5.00",
    total: "105.00",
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
        if (url.endsWith("/quotes") && options?.method === "POST") {
          return { ok: true, json: async () => quote() };
        }
        if (url.endsWith("/quotes") && !options?.method) {
          return { ok: true, json: async () => [] };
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

    fireEvent.click(screen.getByRole("button", { name: "Mark as sent" }));
    expect(await screen.findByText(/SENT · Valid until/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Record accepted" }));
    expect(await screen.findByText(/ACCEPTED · Valid until/)).toBeInTheDocument();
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
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(6));
  });
});
