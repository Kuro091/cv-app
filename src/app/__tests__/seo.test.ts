import { describe, expect, test } from "vite-plus/test";
import { profile } from "@/content/profile";
import { shareImage } from "@/content/site";
import { seo } from "../seo";

describe("seo", () => {
  const tags = seo({ title: "T", description: "D", path: "/resume" });

  test("sets the canonical link", () => {
    expect(tags.links).toContainEqual({ rel: "canonical", href: "https://minhlc.me/resume" });
  });

  test("sets the title and description", () => {
    expect(tags.meta).toContainEqual({ title: "T" });
    expect(tags.meta).toContainEqual({ name: "description", content: "D" });
  });

  test("sets Open Graph tags with the share image, its size and its description", () => {
    expect(tags.meta).toContainEqual({ property: "og:site_name", content: profile.name });
    expect(tags.meta).toContainEqual({ property: "og:title", content: "T" });
    expect(tags.meta).toContainEqual({ property: "og:url", content: "https://minhlc.me/resume" });
    expect(tags.meta).toContainEqual({ property: "og:image", content: "https://minhlc.me/og.png" });
    expect(tags.meta).toContainEqual({ property: "og:image:width", content: "1200" });
    expect(tags.meta).toContainEqual({ property: "og:image:height", content: "630" });
    expect(tags.meta).toContainEqual({ property: "og:image:alt", content: shareImage.alt });
  });

  test("sets a large image Twitter card", () => {
    expect(tags.meta).toContainEqual({ name: "twitter:card", content: "summary_large_image" });
  });
});
