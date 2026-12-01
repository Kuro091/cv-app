# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Rebuilt from scratch, replacing the Next 13 site. Decided with the owner:

- TanStack Start (file-based TanStack Router) on Vite+ (`vp`), React 19 with the React Compiler, Tailwind 4 + `cva`, zod for content validation, Playwright, fallow.
- Every page prerendered to static HTML. One server function exists only for the "Ask about my work" chat.
- Structure: `src/app/routes` (thin) → `src/features/*` → `src/content/*` → `src/lib`, one direction, enforced by fallow zones. All copy lives in `src/content/`; no literals in JSX.
- Hosting: Cloudflare Workers for pages and the chat function, replacing S3 + CloudFront. Domain `minhlc.me`. Chat spend cap set in the Anthropic console.

## Users

1. **Recruiters and hiring managers** filling remote, senior, full-time engineering roles. They skim for about 20 seconds: headline, recent companies, impact, stack, then the PDF.
2. **Clients hiring a contractor** for AI automation and full-stack work. They read case studies to judge whether he can solve their problem, then book a call.

## Product Purpose

Personal CV and portfolio of Luu Cong Minh (GitHub `Kuro091`). Success: a recruiter leaves with the PDF or a message sent; a client books a call. The current site fails both: generic copy, 2022 hobby projects, and none of the real work from the resume.

## Positioning

Senior full-stack engineer who ships production AI automation and cares how the code is structured, not only that it works. Architecture is the signature; AI work leads the examples; full-stack depth (TypeScript, NestJS, React, real-time systems, Kubernetes on AWS) backs it. The proof is real production systems he designed and built, shown as recreated interfaces and architecture, not demos.

## Operating Context

- Recruiters arrive from LinkedIn, job boards or a link in an application; often on a laptop between other candidates, sometimes on a phone.
- Clients arrive from a referral or a link; they read deeper and compare against other contractors.
- Both may ask the chat a direct question ("has he run Kubernetes in production?") instead of reading.

## Capabilities and Constraints

- Sections: headline, highlights, experience, case studies, certifications, contact, a printable `/resume` page that the PDF is generated from.
- "Ask about my work" chat, in version 1: answers only from `src/content/`; needs rate limiting and a spending cap.
- "Book a call" for clients. Open: which booking service.
- Employers are named on the experience boards, `/resume` and the PDF. Case studies are anonymized: no company names on case-study pages, and nothing that links a case study to a named employer. Visuals are recreated, not real screenshots: rebuilt HTML illustrations of the interfaces and architecture diagrams drawn as boxes, with client details removed.
- Open: whether phone number and birthday appear on the site (both are on the current site or PDF).

## Brand Commitments

- Name: Luu Cong Minh. The old site used "MINHLC" and a cat avatar; neither is binding.
- Reference the owner likes: rauno.me, for its craft and restraint. Not to be copied.
- Owner asked for some 3D elements and easy navigation, such as a floating section menu. The 3D shows systems he built: case-study architectures as scenes, not decoration.
- Personal brand: he cares about how code is structured, not only that it works. The first page states this in plain text and stays simple; that statement is the impression.
- Feels wrong if: template portfolio look, too corporate, too much text.
- Mascot: an original station-master corgi (not the wallpaper artwork the owner showed, which belongs to another artist). It sits beside the board on the first screen, is the face of the information-desk chat, trots through the 3D platform scenes, and reacts to buttons. Animated and interactive everywhere it appears: follows the cursor, can be petted and clicked for tricks, naps when idle. Drawn in code: ink-line SVG in 2D, a simple low-poly model in 3D.
- UI copy: full words, no abbreviations, no emojis.

## Evidence on Hand

From `public/resume.pdf` (updated with Codemetrics through March 2026):

- **Ekkt Group, waste collection, Tallinn (June 2024 – present, contract):** nationwide truck-tracking PWA with a real-time map (React, OpenLayers, Socket.io); company homepage and self-service app (headless WordPress, Odoo, Plasmic); AI assistant on Microsoft Teams (Azure OpenAI, LangChain, n8n); audio transcription workflow with response caching; helpdesk ticket triage and routing with AI agents; core NestJS backend for the whole waste-management platform (route optimization, GPS tracking, contracts, payments), WebSocket, gRPC, Bull queues, CQRS.
- **Compass, real estate (July 2024 – May 2025):** features in a large monorepo, migration from Redux-Saga/CRA to Zustand/TanStack Query, Cypress and React Testing Library, on-call with Datadog across timezones.
- **Boston Scientific, medical (Nov 2023 – May 2024):** React Native sales app with Microsoft Entra, Kubernetes on AWS, AdminJS; back-office analytics app (React, Chart.js, Socket.io); SolvED Health medical scenario generator (Claude, GPT-4, Supabase).
- **Codemetrics (June 2025 – March 2026):** automated code review SaaS (NestJS, PostgreSQL, Bull, GitHub webhooks, SonarQube).
- **Earlier:** Upp Global Technology (2022–2023: NestJS GraphQL backend for an EdTech product, React frontend for a compensation tool); FPT Software (2019–2022: Vue/Express digital library, SharePoint sites for Singapore healthcare).
- **Certifications:** AWS Solutions Architect Associate, AWS Cloud Practitioner (2022), Apollo Graph Developer Associate (2022) and Professional (2023), with Credly and Apollo links in `data/badges.tsx`.
- **Education:** BSc Computer Science, FPT University, 2017–2020, GPA 3.4.
- **Languages:** English fluent, Vietnamese native.
### Case studies (chosen by the owner)

Found in the owner's repositories under `~/code`; commit shares counted across his identities. Client names never appear on the site.

1. **Offline-first driver tablet app** (Estonian waste-logistics company, via an agency; Dec 2023 – present, about 59% of commits). Drivers work without network: a Workbox service worker and a Dexie (IndexedDB) queue replay writes idempotently; live vehicle positions over socket.io; OpenLayers map library shipped as an npm package and a web component; Redux Toolkit + RTK Query; three languages.
2. **Construction office console** (same company; Nov 2026, about 99%). A TanStack Router/Query/Form/Table app embedded as a shadow-DOM web component inside a ten-year-old PHP ERP; types generated from OpenAPI; edit conflicts resolved with a "keep theirs / use mine" flow.
3. **AI helpdesk and back-office automation** (same company and one other client; Apr – Nov 2026, all his). n8n workflows with a LangChain agent on Azure OpenAI and structured output: triage of ERP helpdesk tickets and chat messages into a task tracker; HR and invoicing syncs between business systems.
4. **Sales app for medical-device sales representatives** (global medical-device company; Aug 2023 – Jun 2024, about 44%). React Native with Azure AD sign-in, push and over-the-air updates; NestJS GraphQL backend with Prisma and Kysely on PostgreSQL; Kubernetes on AWS; k6 load tests.
5. **Faceless Studio** (own product, nameable; Nov 2026, all his). Video pipeline of text, image and voice models: OpenRouter through the Vercel AI SDK, Hatchet durable workflows with approval gates, ElevenLabs voice, Remotion lip-sync rendering, Drizzle on PostgreSQL, contract-first oRPC API, TanStack front end.

Small tiles: cva-preview (published VS Code extension), claude-sounds (Tauri 2 / Rust menu-bar app), a GPS-video web component.

Context he works inside, shown as contribution rather than ownership: the company's microservices (NestJS core API with CQRS, gRPC telematics hub, OIDC auth with WebAuthn and Estonian eID, state waste-registry integration) on Azure Kubernetes with Argo CD.

Skills seen in the repositories and missing from the PDF: TypeScript, PHP, Python (ERP modules), Rust (Tauri); PWA offline sync, Web Components, gRPC, CQRS, OpenAPI, oRPC, WebAuthn, Drizzle, TypeORM, Hatchet; OpenRouter, Vercel AI SDK; Azure (AKS, Blob, Monitor, Entra), Argo CD, Helm, Traefik, Cloudflare; Playwright, Vitest, k6. Vue, Datadog and Supabase appear in no local repository; they come from older roles.

Never on the site: anything from `~/code/_loose-from-WORKING` or the agency root folder (they hold secrets).

- **No metrics on the site.** The owner judged the percentages and counts in the PDF unreliable; describe what each system does, never how much.
- **Absent, must not be fabricated:** testimonials, client logos, real screenshots, team sizes, any metric.

## Product Principles

1. Outcome before stack: every role and case study leads with what the system does for its users, then how it is built. No metrics.
2. The 20-second skim must work with no scrolling past the first screen and no interaction.
3. Show, don't claim: recreated interfaces, architecture diagrams and the working chat replace adjectives.
4. Anonymized but specific: hide names, keep the domain and the shape of the system.
5. One source: the site, the `/resume` page and the PDF never disagree.
