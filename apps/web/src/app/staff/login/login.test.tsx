import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StaffLoginPage from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("staff login", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  it("signs in and routes to the staff workspace", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    render(<StaffLoginPage />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "admin@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "local-test-password" },
    });
    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/staff"));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/dev/login"),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
      }),
    );
  });

  it("shows an actionable message for rejected credentials", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401 });
    render(<StaffLoginPage />);

    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Email or password was not accepted.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
