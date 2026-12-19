import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InquiryForm from "./inquiry-form";

const services = [
  {
    label: "OCEAN",
    title: "Ocean freight",
    description: "Ocean freight service.",
  },
];

const fetchMock = vi.fn();

describe("InquiryForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("submits the entered inquiry and shows confirmation", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    render(<InquiryForm services={services} />);

    fireEvent.change(screen.getByLabelText("Your name *"), {
      target: { value: "Test User" },
    });
    fireEvent.change(screen.getByLabelText("Work email *"), {
      target: { value: "test@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Service"), {
      target: { value: "OCEAN" },
    });
    fireEvent.change(screen.getByLabelText("Shipment details *"), {
      target: { value: "Cargo from origin to destination." },
    });

    const form = screen
      .getByRole("button", { name: /send inquiry/i })
      .closest("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/public/tenants/transbest/inquiries"),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Test User",
          email: "test@example.test",
          company: "",
          service: "OCEAN",
          message: "Cargo from origin to destination.",
        }),
      }),
    );
    expect(
      await screen.findByText(
        "Thank you. Your inquiry was saved for this local demo.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a clear error when the API rejects the inquiry", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    render(<InquiryForm services={services} />);

    const form = screen
      .getByRole("button", { name: /send inquiry/i })
      .closest("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We could not submit this demo inquiry.",
    );
  });
});
