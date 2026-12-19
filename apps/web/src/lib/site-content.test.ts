import { describe, expect, it } from "vitest";
import { DEMO_SITE_CONTENT, isSiteContent } from "./site-content";

describe("site content validation", () => {
  it("accepts the site's complete content shape", () => {
    expect(isSiteContent(DEMO_SITE_CONTENT)).toBe(true);
  });

  it("rejects malformed service cards", () => {
    const invalidContent = {
      ...DEMO_SITE_CONTENT,
      services: [{ label: "FCL", title: 12, description: "Not valid" }],
    };

    expect(isSiteContent(invalidContent)).toBe(false);
  });
});
