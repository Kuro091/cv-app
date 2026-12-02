import type { ComponentProps, ReactNode } from "react";
import { ClientOnly, HeadContent, Link, Scripts, createRootRoute } from "@tanstack/react-router";
import { site } from "@/content/site";
import { Corgi } from "@/features/corgi/corgi";
import { InformationDesk } from "@/features/information-desk/desk-panel";
import { besideSectionMenu } from "@/features/navigation/section-menu";
import { departuresId, mainContentId } from "@/content/sections";
import { StationBar } from "@/features/navigation/station-bar";
import { cn } from "@/lib/cn";
import stylesUrl from "@/styles.css?url";
import signFontUrl from "@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?url";
import bodyFontUrl from "@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2?url";

// The first screen is set in both faces; fetched only once the stylesheet names them, they arrive late and shift it.
const fontPreloads = [signFontUrl, bodyFontUrl].map((href): ComponentProps<"link"> => ({
  rel: "preload",
  href,
  as: "font",
  type: "font/woff2",
  crossOrigin: "anonymous",
}));

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: stylesUrl },
      ...fontPreloads,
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
    <main
      id={mainContentId}
      className={cn(
        "flex min-h-[calc(100svh-var(--spacing-station-bar))] flex-col justify-center gap-8",
        besideSectionMenu,
      )}
    >
      <h1 className="font-sign text-4xl tracking-[0.04em] uppercase md:text-6xl">
        {site.labels.notFound}
      </h1>
      <Link
        to="/"
        hash={departuresId}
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
      {/* On a phone the last content scrolls up clear of the corgi resting in the corner. */}
      <body className="max-md:pb-corgi-room print:pb-0">
        <a
          href={`#${mainContentId}`}
          className="fixed top-3 left-3 z-40 rounded-md border-2 border-flap-edge bg-flap px-4 py-2 font-sign text-lg tracking-[0.1em] text-ink uppercase shadow-flap not-focus:sr-only print:hidden"
        >
          {site.labels.skipToContent}
        </a>
        <InformationDesk>
          <StationBar />
          {/* The corgi finds its home from the window, so it first appears once scripts run. */}
          <ClientOnly>
            <Corgi />
          </ClientOnly>
          {children}
        </InformationDesk>
        <Scripts />
      </body>
    </html>
  );
}
