import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StaffInquiriesPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const inquiry = {
  id: "inquiry-id",
  name: "Customer One",
  email: "customer@example.test",
  company: "Example Co",
  service: "FCL",
  message: "Please quote this shipment.",
  status: "NEW",
  createdAt: "2026-12-19T12:00:00.000Z",
  customer: null,
};

const customer = {
  id: "customer-id",
  name: "Example Customer",
  contactName: "Customer One",
  email: "customer@example.test",
  createdAt: "2026-12-19T12:00:00.000Z",
};

describe("staff inquiry inbox", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    router.replace.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads inquiries, updates status, and links an existing customer", async () => {
    fetchMock.mockImplementation(
      async (url: string, options?: RequestInit) => {
        if (url.endsWith("/api/staff/inquiries") && !options?.method) {
          return { ok: true, json: async () => [inquiry] };
        }
        if (url.endsWith("/api/staff/customers")) {
          return { ok: true, json: async () => [customer] };
        }
        if (url.endsWith("/status")) {
          return { ok: true, json: async () => ({ id: inquiry.id }) };
        }
        if (options?.method === "PATCH") {
          return { ok: true, json: async () => customer };
        }
        return { ok: false };
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffInquiriesPage />);
    expect(await screen.findByText("Customer One")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "CONTACTED" },
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/staff/inquiries/inquiry-id/status"),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ status: "CONTACTED" }),
      }),
    );

    fireEvent.change(screen.getByLabelText("Customer"), {
      target: { value: customer.id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Link customer" }));

    expect(
      await screen.findByText("Linked Example Customer to the inquiry."),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/staff/inquiries/inquiry-id/customer"),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ customerId: customer.id }),
      }),
    );
  });

  it("creates and links a customer from an inquiry", async () => {
    fetchMock.mockImplementation(
      async (url: string, options?: RequestInit) => {
        if (url.endsWith("/api/staff/inquiries") && !options?.method) {
          return { ok: true, json: async () => [inquiry] };
        }
        if (url.endsWith("/api/staff/customers")) {
          return { ok: true, json: async () => [] };
        }
        if (options?.method === "POST") {
          return { ok: true, json: async () => customer };
        }
        return { ok: false };
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffInquiriesPage />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Create customer from inquiry",
      }),
    );

    expect(
      await screen.findByText("Created customer Example Customer from the inquiry."),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/staff/inquiries/inquiry-id/customer"),
      expect.objectContaining({ method: "POST" }),
    );
  });
});
