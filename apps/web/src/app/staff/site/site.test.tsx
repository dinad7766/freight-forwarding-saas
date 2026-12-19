import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StaffSitePage from "./page";
import { DEMO_SITE_CONTENT, type SiteContent } from "@/lib/site-content";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const fetchMock = vi.fn();

vi.mock("next/link", () => ({ default: "a" }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("staff site editor", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves a draft before publishing it", async () => {
    const publishedAt = "2026-12-19T12:00:00.000Z";
    fetchMock.mockImplementation(
      async (_url: string, options?: RequestInit) => {
        if (options?.method === "PATCH") {
          const draft = JSON.parse(String(options.body)) as SiteContent;
          return {
            ok: true,
            json: async () => ({ draftContent: draft, publishedAt: null }),
          };
        }
        if (options?.method === "POST") {
          return {
            ok: true,
            json: async () => ({
              publishedAt,
              content: { ...DEMO_SITE_CONTENT, companyName: "Updated Freight" },
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            draftContent: DEMO_SITE_CONTENT,
            publishedAt: null,
            isPublished: false,
          }),
        };
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<StaffSitePage />);
    const companyName = await screen.findByLabelText("Company name");
    fireEvent.change(companyName, {
      target: { value: "Updated Freight" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save and publish" }));

    expect(
      await screen.findByText(
        "Your current draft is now published on the public site.",
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock.mock.calls[1][1]).toEqual(
      expect.objectContaining({
        method: "PATCH",
        body: expect.stringContaining('"companyName":"Updated Freight"'),
      }),
    );
    expect(fetchMock.mock.calls[2][1]).toEqual(
      expect.objectContaining({ method: "POST" }),
    );
  });
});
