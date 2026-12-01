import { site } from "@/content/site";

interface SeoInput {
  title: string;
  description: string;
  path: string;
  image?: string;
}

export function seo({ title, description, path, image = "/og.png" }: SeoInput) {
  const url = new URL(path, site.url).href;
  const imageUrl = new URL(image, site.url).href;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: imageUrl },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
