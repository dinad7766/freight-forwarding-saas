import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StaffInquiriesPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("staff inquiry inbox", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads tenant inquiries and persists a status change", async () => {
    vi.stubGlobal(
      "fetch",
      fetchMock
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [
            {
              id: "inquiry-id",
              name: "Customer One",
              email: "customer@example.test",
              company: "Example Co",
              service: "FCL",
              message: "Please quote this shipment.",
              status: "NEW",
              createdAt: "2026-12-19T12:00:00.000Z",
            },
          ],
        })
        .mockResolvedValueOnce({ ok: true }),
    );

    render(<StaffInquiriesPage />);
    expect(await screen.findByText("Customer One")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "CONTACTED" },
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/staff/inquiries/inquiry-id/status"),
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ status: "CONTACTED" }),
      }),
    );
    expect(
      await screen.findByText("Inquiry status updated."),
    ).toBeInTheDocument();
  });
});
