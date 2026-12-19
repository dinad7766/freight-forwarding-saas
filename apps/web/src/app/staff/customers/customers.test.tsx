import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StaffCustomersPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("staff customer directory", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    router.replace.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates and displays a customer", async () => {
    const customer = {
      id: "customer-id",
      name: "Example Logistics",
      contactName: "Alex Customer",
      email: "alex@example.test",
      createdAt: "2026-12-19T12:00:00.000Z",
    };
    fetchMock
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => customer });
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffCustomersPage />);
    fireEvent.change(await screen.findByLabelText("Customer or company name"), {
      target: { value: customer.name },
    });
    fireEvent.change(screen.getByLabelText("Primary contact"), {
      target: { value: customer.contactName },
    });
    fireEvent.change(screen.getByLabelText("Contact email"), {
      target: { value: customer.email },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create customer" }));

    expect(await screen.findByText("Customer created.")).toBeInTheDocument();
    expect(screen.getByText(customer.name)).toBeInTheDocument();
    expect(screen.getByText(customer.contactName)).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/staff/customers"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: customer.name,
          contactName: customer.contactName,
          email: customer.email,
        }),
      }),
    );
  });
});
