import type { ReactNode } from "react";
import { HeadContent, Link, Scripts, createRootRoute } from "@tanstack/react-router";
import { site } from "@/content/site";
import stylesUrl from "@/styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: stylesUrl },
      { rel: "icon", href: "/favicon.ico" },
    ],
    // Marks a page whose scripts run, before first paint, so a flap that will flip can start closed.
    scripts: [{ children: "document.documentElement.classList.add('js')" }],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-7xl flex-col justify-center gap-8 px-4 md:px-10">
      <h1 className="font-sign text-4xl tracking-[0.04em] uppercase md:text-6xl">
        {site.labels.notFound}
      </h1>
      <Link
        to="/"
        hash="departures"
        className="font-sign text-2xl tracking-[0.08em] text-dim uppercase underline decoration-flap-edge underline-offset-4 hover:text-ink hover:decoration-ink"
      >
        {site.labels.backToDepartures}
      </Link>
    </main>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
