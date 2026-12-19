import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "./page";
import { DEMO_SITE_CONTENT } from "@/lib/site-content";

describe("public microsite", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders published tenant content and contact links", async () => {
    const publishedContent = {
      ...DEMO_SITE_CONTENT,
      companyName: "Published Freight Co",
      contactEmail: "hello@example.test",
      contactPhone: "+1-555-0100",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => publishedContent,
      }),
    );

    render(<Home />);

    expect(
      await screen.findByText("Preview website · Published tenant content"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "hello@example.test" }),
    ).toHaveAttribute("href", "mailto:hello@example.test");
    expect(screen.getByRole("link", { name: "+1-555-0100" })).toHaveAttribute(
      "href",
      "tel:+1-555-0100",
    );
    expect(
      screen.getByRole("heading", { name: /Every shipment/ }),
    ).toBeInTheDocument();
  });
});
