import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StaffShipmentsPage from "./page";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("staff shipment jobs", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    router.replace.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists tenant shipment jobs with their accepted quote and inquiry", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "shipment-id",
          createdAt: "2026-12-19T12:00:00.000Z",
          quote: {
            id: "quote-id",
            currency: "USD",
            total: "150.00",
            inquiry: {
              id: "inquiry-id",
              name: "Alex Customer",
              company: "Example Logistics",
            },
            customer: { id: "customer-id", name: "Example Logistics" },
          },
        },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffShipmentsPage />);

    expect(await screen.findByText("Shipment job shipment-id")).toBeInTheDocument();
    expect(screen.getByText("Customer: Example Logistics")).toBeInTheDocument();
    expect(screen.getByText("Accepted quote: USD 150.00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View accepted quote" })).toHaveAttribute(
      "href",
      "/staff/inquiries/inquiry-id/quotes",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/staff/shipments"),
      expect.objectContaining({ credentials: "include" }),
    );
  });
});
