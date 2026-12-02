import { profile } from "@/content/profile";
import { shareImage, site } from "@/content/site";

interface SeoInput {
  title: string;
  description: string;
  path: string;
}

export function seo({ title, description, path }: SeoInput) {
  const url = new URL(path, site.url).href;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: profile.name },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: new URL(shareImage.path, site.url).href },
      { property: "og:image:width", content: String(shareImage.width) },
      { property: "og:image:height", content: String(shareImage.height) },
      { property: "og:image:alt", content: shareImage.alt },
      // X reads the title, description and image from the Open Graph tags.
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
