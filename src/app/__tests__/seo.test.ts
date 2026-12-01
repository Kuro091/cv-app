import { describe, expect, it } from "vite-plus/test";
import { seo } from "../seo";

describe("seo", () => {
  const tags = seo({ title: "T", description: "D", path: "/resume" });

  it("sets the canonical link", () => {
    expect(tags.links).toContainEqual({ rel: "canonical", href: "https://minhlc.me/resume" });
  });

  it("sets the title and description", () => {
    expect(tags.meta).toContainEqual({ title: "T" });
    expect(tags.meta).toContainEqual({ name: "description", content: "D" });
  });

  it("sets Open Graph tags with the default image", () => {
    expect(tags.meta).toContainEqual({ property: "og:title", content: "T" });
    expect(tags.meta).toContainEqual({ property: "og:url", content: "https://minhlc.me/resume" });
    expect(tags.meta).toContainEqual({ property: "og:image", content: "https://minhlc.me/og.png" });
  });

  it("sets a large image Twitter card", () => {
    expect(tags.meta).toContainEqual({ name: "twitter:card", content: "summary_large_image" });
    expect(tags.meta).toContainEqual({
      name: "twitter:image",
      content: "https://minhlc.me/og.png",
    });
  });

  it("accepts a custom image path", () => {
    const custom = seo({ title: "T", description: "D", path: "/", image: "/x.png" });
    expect(custom.meta).toContainEqual({
      property: "og:image",
      content: "https://minhlc.me/x.png",
    });
  });
});
