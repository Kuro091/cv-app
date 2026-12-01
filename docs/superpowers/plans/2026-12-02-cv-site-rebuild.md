# CV Site Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Next 13 CV site with a prerendered TanStack Start site in the "Departures Hall" world: a split-flap board home page, five case-study platforms with 3D architecture scenes, an interactive station-master corgi, an "Ask about my work" chat, and a résumé page that prints the PDF, deployed on Cloudflare Workers at `minhlc.me`.

**Architecture:** TanStack Start with every page prerendered; one server route (`/api/chat`) runs on the Worker. All copy and facts live in zod-validated files under `src/content/`; features render them; routes stay thin. Import direction `app → features → content → lib`, enforced by fallow zones.

**Tech Stack:** Vite+ (`vite-plus` 1.8, `vp`), `@tanstack/react-start` 1.170 + `@tanstack/react-router`, React 19 + React Compiler, Tailwind 4 + `cva` + `tailwind-merge`, zod 4, `motion` 14 (`motion/react`), `@react-three/fiber` 9 + `@react-three/drei` 10 + `three`, `@anthropic-ai/sdk` 1.16, `@cloudflare/vite-plugin` + `wrangler` 4, Vitest + Testing Library + MSW, Playwright 1.65, fallow 3.

**Spec:** `docs/superpowers/specs/2026-12-02-cv-site-rebuild-design.md`. Also read `PRODUCT.md` (facts, evidence, case studies) and `.impeccable/surfaces/src-app-routes-index-tsx.md` (direction contract). The picked first-screen sketch is `.impeccable/mocks/decision/assigned.html`.

## Global Constraints

- Work on branch `rebuild` in `~/code/personal/cv-app`. Commit after each task; plain `git commit`, never `--no-verify`, no AI attribution or `Co-Authored-By` lines. Do not push.
- Libraries before hand-rolling: check the installed version's API and the latest release (context7 or the package docs) before writing against any library. Reading: search first, then read the matching range of large files.
- Before any UI edit, read `/Users/kuro091/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/reference/craft-floor.md`. UI follows the direction contract: board black ground, charcoal flaps with a hinge line, warm white flap ink, amber only for "now" and the primary action, dimmed grey for archived, condensed signage capitals for flaps and signs, a plain readable sans for body; no gradients, glass or glow; text contrast at least 4.5:1.
- Lint rules copy `~/code/work/FUTUREVISION/construction-module-components/vite.config.ts` `lint` block (minus its query/api-client `no-restricted-imports` paths): `oxc/no-barrel-file`, `typescript/consistent-type-assertions` (`never`), `typescript/no-non-null-assertion`, `typescript/no-unsafe-type-assertion`, `typescript/no-unnecessary-condition`, `complexity` 15, `react/rules-of-hooks`, `react/exhaustive-deps`, `import/no-cycle`, `unicorn/filename-case` kebab (off for `src/app/routes/**`), `react/jsx-no-literals` (off in tests), `typeAware` + `typeCheck`.
- All user-facing copy lives in `src/content/`. Full words, no abbreviations, no emojis. No metrics anywhere (no percentages, no counts of commits, tickets, entities, domains). No client name on any case-study page; employers are named only on experience rows, `/resume` and the PDF.
- Never read, copy or publish `~/code/_loose-from-WORKING` or loose files at the top level of `~/code/work/FUTUREVISION`. Repositories inside `~/code/work/FUTUREVISION/*` and `~/code/personal/MarkS`, `~/code/personal/faceless-studio` may be read for architecture. Never print `.env` files or secrets.
- Tests mock only boundaries (HTTP via MSW, `matchMedia`, `IntersectionObserver`, WebGL context, timers); never `vi.mock` our own modules.
- Comments: none by default; one line for a non-obvious why. No task numbers in code.
- Every page works with JavaScript animation off and `prefers-reduced-motion: reduce`: content is visible, nothing waits on an animation.
- Site URL `https://minhlc.me`. Chat model `claude-opus-5-5`, effort `low`, streaming, `fallbacks: "default"` with beta `server-side-fallback-2026-07-01`.
- Before handing back each task: `pnpm exec vp check --fix`, the task's tests, `pnpm exec vp build`. Full suites (`vp test run`, `pnpm e2e`, `pnpm run fallow`) at the end of each phase.
- Self-review before each commit: the staged diff, then each touched module read whole; one home per concept, no duplicated logic, no hand-rolled code a library covers, flat top-down flow, leftovers made dead by the change removed. For UI tasks, look at the screen at 1440 and 390 wide before committing.

## Review Focus

1. **Reduced motion or animation off:** the statement, board rows and corgi render in their final state at once; nothing is hidden until an animation runs. Tests in Tasks 4, 5, 14.
2. **WebGL unavailable or slow device:** a platform page shows the SVG architecture drawing in place of the 3D scene, with the same nodes and labels. Test in Task 11.
3. **Phone width (390 px):** the flap statement wraps by word into more rows instead of overflowing; the section menu moves to a bottom bar; no horizontal scroll. Tests in Tasks 4, 5.
4. **Chat abuse and outages:** over-long messages, too many turns, rapid repeats, Anthropic spend limit reached, network failure: each gets a clear desk message and no unbounded spend. Tests in Tasks 16, 17.
5. **Keyboard only:** every board row, menu sign, the corgi and the chat are reachable and operable with Tab, Enter and Escape, with a visible focus ring. Tests in Tasks 5, 14, 17.

---

## Phase A: Static site live

### Task 1: Scaffold on TanStack Start, Vite+ and Cloudflare

**Files:**
- Delete: `pages/`, `components/`, `data/`, `lib/`, `utils/`, `styles/`, `next.config.js`, `postcss.config.js`, `tailwind.config.js`, `.eslintrc.json`, `yarn.lock`, `public/thirteen.svg`, `public/vercel.svg`, `public/next.svg`, `public/images/`, `public/projects/`, `public/creds/`. Keep `public/resume.pdf` until Task 6 replaces it, `public/favicon.ico`.
- Create: `package.json`, `pnpm-workspace.yaml`, `vite.config.ts`, `tsconfig.json`, `wrangler.jsonc`, `.fallowrc.json`, `playwright.config.ts`, `src/router.tsx`, `src/app/routes/__root.tsx`, `src/app/routes/index.tsx`, `src/styles.css`, `src/lib/cn.ts`, `src/testing/setup-tests.ts`, `e2e/smoke.spec.ts`
- Modify: `.gitignore` (add `dist/`, `.wrangler/`, `test-results/`, `playwright-report/`, `src/app/routeTree.gen.ts`, `.impeccable/mocks/`, `.impeccable/review/`)

**Interfaces:**
- Produces: `cn(...inputs: ClassValue[]): string` in `src/lib/cn.ts` (`clsx` + `tailwind-merge`); router with routes in `src/app/routes`, generated tree `src/app/routeTree.gen.ts`; `@/` alias to `src/`.

- [ ] **Step 1:** `git switch -c rebuild`, delete the files listed, then create `package.json` with `"type": "module"`, `devEngines.packageManager` pnpm 12.16.1, scripts `dev: vp dev`, `build: vp build`, `preview: vp preview`, `check: vp check`, `test: vp test`, `e2e: playwright test`, `fallow: fallow dead-code && fallow architecture && fallow dupes --fail-on-issues && fallow health --max-cyclomatic 15 --max-cognitive 15`, `deploy: vp build && wrangler deploy`. Install the stack above plus `clsx`, `class-variance-authority`, `babel-plugin-react-compiler`, `@rolldown/plugin-babel`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `msw`. Copy `pnpm-workspace.yaml` catalog shape from the reference project with `vite-plus` 1.8.0.
- [ ] **Step 2:** `vite.config.ts` with `defineConfig` from `vite-plus`; plugins in this order: `cloudflare({ viteEnvironment: { name: "ssr" } })`, `tanstackStart({ srcDirectory: "src", router: { routesDirectory: "app/routes", generatedRouteTree: "app/routeTree.gen.ts" }, prerender: { enabled: true, crawlLinks: true } })`, `react()`, `babel({ presets: [reactCompilerPreset()] })`, `tailwindcss()`. Verify the `tanstackStart` option names for router paths against the installed version. Test block: jsdom, `src/**/*.test.{ts,tsx}`, setup `src/testing/setup-tests.ts`. Lint block per Global Constraints.
- [ ] **Step 3:** `wrangler.jsonc`: `name: "minhlc-cv"`, `compatibility_date: "2026-11-01"`, `compatibility_flags: ["nodejs_compat"]`, `main: "@tanstack/react-start/server-entry"`.
- [ ] **Step 4:** `__root.tsx` renders `<html lang="en">`, `HeadContent`, body with `Outlet`, `Scripts`, and imports `src/styles.css`; `index.tsx` renders the text "Luu Cong Minh" taken from a temporary `src/content/profile.ts` export (Task 2 replaces it).
- [ ] **Step 5: Write the failing e2e smoke test** `e2e/smoke.spec.ts`: `test("home is prerendered")` loads `/` against `vp preview` (Playwright `webServer`: `pnpm build && pnpm preview --port 4173`), asserts `page.getByRole("heading", { level: 1 })` contains `"Luu Cong Minh"`, and asserts the build output contains a prerendered `index.html` (read `dist/client/index.html` with `fs` and expect it to include `Luu Cong Minh`; adjust the path to the real output folder).
- [ ] **Step 6:** Run `pnpm e2e e2e/smoke.spec.ts`. Expected: PASS once config is right; fix config until it does.
- [ ] **Step 7:** `.fallowrc.json` zones: `app` (`src/app/**`), `features` (`src/features/**`), `content` (`src/content/**`), `ui` (`src/components/ui/**`), `lib` (`src/lib/**`); allowed direction `app → features → ui → content → lib`, `features → content`, `features → lib`. Run `pnpm run fallow`, `pnpm exec vp check`. Expected: clean.
- [ ] **Step 8:** Commit `chore: replace Next app with TanStack Start scaffold`.

### Task 2: Content model and facts

**Files:**
- Create: `src/content/schema.ts`, `src/content/site.ts`, `src/content/profile.ts`, `src/content/experience.ts`, `src/content/case-studies.ts`, `src/content/side-projects.ts`, `src/content/credentials.ts`, `src/content/__tests__/content.test.ts`
- Delete: the temporary profile export from Task 1 (replaced)

**Interfaces:**
- Produces (all zod schemas in `schema.ts`, inferred types exported, data files export parsed constants):
  - `site: Site` — `{ url: "https://minhlc.me", email: string, linkedin: string, github: string, bookingUrl: string, labels: Record<LabelKey, string> }` where `LabelKey` is a union of every button, menu and heading label the UI shows (`bookCall`, `downloadResume`, `informationDesk`, `nowBoarding`, `departures`, `earlierBoards`, `sideProjects`, `credentials`, `contact`, `askPlaceholder`, `deskClosed`, …; later tasks add keys here).
  - `profile: Profile` — `{ name: "Luu Cong Minh", headline: string, statement: string, location: "Hanoi, Viet Nam", availability: string, summary: string, languages: string[] }`; `statement` = `"I build systems that stay easy to change."`
  - `roles: Role[]` — `{ id, employer, title, location, start: "YYYY-MM", end: "YYYY-MM" | null, summary, stack: string[] }`, newest first; employers and periods from `public/resume.pdf` (Ekkt Group 2024-06–present; Compass 2024-07–2025-05; Boston Scientific 2023-11–2024-05; Codemetrics 2025-06–2026-03; Upp Global Technology 2022-05–2023-10; FPT Software 2019-09–2022-04).
  - `caseStudies: CaseStudy[]` — `{ slug, title, domain, summary, period: { start, end }, status: "now" | "live" | "archived", share: string, stack: string[], decisions: { title, why }[], architecture: { nodes: { id, kind: "client" | "service" | "queue" | "store" | "external", label }[], edges: { from, to, kind: "request" | "message" | "stream" }[] } }`. Task 2 fills `slug`, `title`, `domain`, `summary`, `period`, `status`, `share`, `stack` for the five systems in `PRODUCT.md`; `decisions` and `architecture` start as one placeholder node each and are filled in Task 9.
  - `sideProjects: SideProject[]` — `{ name, summary, url?: string, stack: string[] }` (cva-preview, claude-sounds, GPS video web component).
  - `certifications: Certification[]` — `{ name, issuer, year, url }`; `education: Education[]` — `{ degree, school, start, end }`.

- [ ] **Step 1: Write the failing tests** in `content.test.ts`:
  - `test("every content file parses")` — each export passes its schema (`schema.parse` throws otherwise).
  - `test("case studies never name an employer")` — for every case study, `JSON.stringify(study)` contains none of `roles.map(r => r.employer)` (case-insensitive), nor `"Ekkt"`, `"EKT"`, `"Boston Scientific"`, `"Compass"`, `"FutureVision"`.
  - `test("no metrics in any copy")` — every string in every content export fails `/\d+\s?%|\d+\+/`.
  - `test("slugs are unique kebab-case")` — `/^[a-z0-9]+(-[a-z0-9]+)*$/` and no duplicates.
  - `test("one role and one case study are current")` — exactly one role has `end === null` (Ekkt Group) and exactly one case study has `status === "now"`.
- [ ] **Step 2:** Run `pnpm exec vp test run src/content`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Write the schemas and data. Copy is short: `summary` at most two sentences, `share` one plain sentence in words ("Built most of the app and its offline sync"). Mark every file a draft for the owner in the commit message, not in the code.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: content model with profile, roles and case studies`.

### Task 3: Tokens, fonts and UI primitives

**Files:**
- Modify: `src/styles.css`
- Create: `src/components/ui/station-button.tsx`, `src/components/ui/sign.tsx`, `src/components/ui/stack-tags.tsx`, `src/components/ui/__tests__/station-button.test.tsx`

**Interfaces:**
- Produces: CSS tokens on `:root` — `--color-board`, `--color-flap`, `--color-flap-edge`, `--color-ink`, `--color-amber`, `--color-dim`, `--color-signal-live`, `--font-sign`, `--font-body`, `--motion-flip`, `--motion-quick` (reduced motion sets motion tokens to `0ms`), exposed to Tailwind via `@theme`.
- `StationButton` — `({ variant: "primary" | "outline", href?: string, onClick?: () => void, children }: Props) => JSX.Element`; renders `<a>` when `href`, else `<button>`; variants via `cva`.
- `Sign` — `({ number?: string, children, tone: "now" | "live" | "archived" }) => JSX.Element` enamel platform sign.
- `StackTags` — `({ items: string[] }) => JSX.Element`.

- [ ] **Step 1: Write the failing test** `station-button.test.tsx`: `test("renders a link when href is given")` expects `getByRole("link", { name: "Book a call" })` with `href`; `test("renders a button otherwise")` expects `getByRole("button")` and calls `onClick` on Enter.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Pick and self-host the two faces with `@fontsource` packages (a condensed signage face for flaps and signs; a readable sans for body; neither from the craft-floor's training-default list), define tokens matching `.impeccable/mocks/decision/assigned.html`, build the three primitives.
- [ ] **Step 4:** Run the test. Expected: PASS. `vp check` clean.
- [ ] **Step 5:** Commit `feat: board tokens, fonts and station primitives`.

### Task 4: Split-flap text

**Files:**
- Create: `src/features/board/flap-text.tsx`, `src/features/board/layout-flaps.ts`, `src/features/board/__tests__/layout-flaps.test.ts`, `src/features/board/__tests__/flap-text.test.tsx`

**Interfaces:**
- `layoutFlaps(text: string, columns: number): string[]` — splits into rows by whole words, each row at most `columns` characters; a word longer than `columns` is split across rows.
- `FlapText` — `({ text: string, columns: number, size: "large" | "small", tone: "ink" | "amber", animate: boolean }) => JSX.Element`. Renders one tile per character, tiles `aria-hidden`, plus the full text in a visually hidden element (or `aria-label` on a `role="img"`-free wrapper heading, whichever keeps the heading semantic). Columns come from a container query, not the viewport.

- [ ] **Step 1: Write the failing tests:**
  - `layoutFlaps("I build systems that stay easy to change.", 17)` → `["I BUILD SYSTEMS", "THAT STAY EASY TO", "CHANGE."]` (uppercased).
  - `layoutFlaps("I build systems that stay easy to change.", 9)` → every row length ≤ 9, words intact.
  - `layoutFlaps("supercalifragilistic", 8)` → rows of ≤ 8 characters.
  - `FlapText` exposes its text to the accessibility tree: `getByText("I build systems that stay easy to change.")` (hidden-visually is fine).
  - With `matchMedia("(prefers-reduced-motion: reduce)")` mocked to match, `animate` true renders final characters immediately (every tile shows its final letter on first render).
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. Flip animation with `motion/react` (`useReducedMotion`; each tile cycles through a few letters and settles, staggered left to right, total under 1.2 s), started once on mount.
- [ ] **Step 4:** Run them. Expected: PASS.
- [ ] **Step 5:** Commit `feat: split-flap text`.

### Task 5: Home page board and floating section menu

**Files:**
- Create: `src/features/board/first-screen.tsx`, `src/features/board/departure-row.tsx`, `src/features/board/departures.tsx`, `src/features/board/earlier-boards.tsx`, `src/features/board/side-projects.tsx`, `src/features/board/credentials.tsx`, `src/features/board/contact.tsx`, `src/features/navigation/section-menu.tsx`, `src/features/navigation/sections.ts`, `src/features/board/__tests__/home.test.tsx`, `e2e/home.spec.ts`
- Modify: `src/app/routes/index.tsx`

**Interfaces:**
- Consumes: `site`, `profile`, `roles`, `caseStudies`, `sideProjects`, `certifications`, `education` (Task 2); `FlapText` (Task 4); primitives (Task 3).
- Produces: `homeSections: { id: string, label: LabelKey, number: string }[]` in `sections.ts` (ids `start`, `departures`, `earlier`, `side-projects`, `credentials`, `contact`); `SectionMenu({ sections }: { sections: Section[] })` — fixed vertical signs on the right edge from 768 px up, bottom bar below; current section (Motion `useInView` per section) shown amber with `aria-current="location"`; Task 14 adds a `onJump` hook for the corgi.
- `DepartureRow({ study }: { study: CaseStudy })` — a link to `/work/$slug` laid out as columns period, title, stack, status.

- [ ] **Step 1: Write the failing component test** `home.test.tsx` (render the index route component): the `h1` holds the profile name; the statement is present; links "Book a call" (`href` = `site.bookingUrl`) and "Download résumé" (`href="/resume.pdf"`, `download`); a "Now boarding" row names the `status: "now"` case study; five departure links point at `/work/<slug>`; earlier boards list every role with its employer; the section menu has one item per `homeSections` entry.
- [ ] **Step 2: Write the failing e2e** `home.spec.ts`: at 1440×900 the first viewport (no scroll) shows name, statement, both buttons and the "Now boarding" row (`toBeInViewport`); at 390×844 `document.documentElement.scrollWidth <= 390`; Tab reaches the menu signs and Enter on "Contact" scrolls `#contact` into view; with `reducedMotion: "reduce"` the statement text is visible immediately.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement to match the FIRST VIEWPORT block of the direction contract and the sketch; rows below follow one row format; older boards dim per the state vocabulary (amber current, white live, dimmed archived).
- [ ] **Step 5:** Run both. Expected: PASS. Look at 1440 and 390 wide.
- [ ] **Step 6:** Commit `feat: departure board home page and section menu`.

### Task 6: Résumé page and generated PDF

**Files:**
- Create: `src/features/resume/resume-sheet.tsx`, `src/app/routes/resume.tsx`, `scripts/print-resume.ts`, `e2e/resume.spec.ts`
- Delete: `public/resume.pdf` (now generated)

**Interfaces:**
- Consumes: all content exports.
- Produces: `/resume` page (screen and `@media print` styles: white paper, black text, A4, two pages at most); `scripts/print-resume.ts` — `node scripts/print-resume.ts <baseUrl> <outFile>` uses Playwright Chromium `page.pdf({ format: "A4", printBackground: true })` on `<baseUrl>/resume`; `package.json` script `pdf` runs it against `vp preview` and writes into the built client folder as `resume.pdf`; `deploy` becomes `vp build && pnpm pdf && wrangler deploy`.

- [ ] **Step 1: Write the failing e2e** `resume.spec.ts`: `/resume` shows every role's employer, title and period, every certification, education and languages; after `pnpm pdf`, the PDF file exists and is larger than 10 kB; `page.emulateMedia({ media: "print" })` hides the section menu.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the sheet (case studies appear as short anonymized lines under "Selected systems"), the route, the script.
- [ ] **Step 4:** Run it. Expected: PASS. Open the PDF and check it reads as a résumé.
- [ ] **Step 5:** Commit `feat: résumé page and generated PDF`.

### Task 7: Head tags and link previews

**Files:**
- Create: `src/lib/seo.ts`, `src/lib/__tests__/seo.test.ts`, `scripts/capture-og.ts`
- Modify: `src/app/routes/__root.tsx`, `src/app/routes/index.tsx`, `src/app/routes/resume.tsx`, `package.json`

**Interfaces:**
- `seo({ title, description, path, image }: { title: string; description: string; path: string; image?: string }): { meta: MetaTag[]; links: LinkTag[] }` — title, description, canonical `https://minhlc.me<path>`, Open Graph and Twitter card tags; used by every route's `head`.
- `scripts/capture-og.ts <baseUrl> <outFile>` — screenshots the home first screen at 1200×630 into the client folder as `og.png`; chained in `deploy` after `pdf`.

- [ ] **Step 1: Write the failing test** `seo.test.ts`: `seo({ title: "T", description: "D", path: "/resume" })` includes `{ rel: "canonical", href: "https://minhlc.me/resume" }`, `og:title` T, `og:url` the canonical URL, and `og:image` `https://minhlc.me/og.png` by default.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement and wire into each route's `head`; extend the Task 1 smoke e2e to assert the prerendered `index.html` contains the canonical link and `og:title`.
- [ ] **Step 4:** Run unit and smoke. Expected: PASS.
- [ ] **Step 5:** Commit `feat: head tags and link preview image`.

### Task 8: Deploy workflow

**Files:**
- Modify: `.github/workflows/deploy.yml` (replace S3 + CloudFront), `wrangler.jsonc`

**Interfaces:**
- `wrangler.jsonc` gains `routes: [{ pattern: "minhlc.me", custom_domain: true }]`.
- Workflow on push to `main`: checkout, pnpm 12.16.1, Node 24, `pnpm install --frozen-lockfile`, `pnpm exec playwright install --with-deps chromium`, `pnpm exec vp check`, `pnpm exec vp test run`, `pnpm run fallow`, `pnpm deploy` with env `CLOUDFLARE_API_KEY` and `CLOUDFLARE_EMAIL` from repository secrets (Global API Key auth). Chat secret `ANTHROPIC_API_KEY` is set once with `wrangler secret put`, not in the workflow.

- [ ] **Step 1:** Write the workflow and route config.
- [ ] **Step 2:** Run `pnpm exec wrangler deploy --dry-run --outdir .wrangler/dry` after `vp build`. Expected: exits 0 and lists the assets and the server entry.
- [ ] **Step 3:** Commit `ci: deploy to Cloudflare Workers`. Do not run a real deploy: the controller asks the owner first (DNS must be active on Cloudflare and the GitHub secrets set).

---

## Phase B: Platforms and 3D scenes

### Task 9: Case-study research and content

**Files:**
- Modify: `src/content/case-studies.ts`, `src/content/__tests__/content.test.ts`

**Interfaces:**
- Fills `decisions` (three to five per system: the structural choice and why, in one or two sentences each) and `architecture` (6–14 nodes, real component kinds and flows) for each case study, read from: driver tablet app `~/code/work/FUTUREVISION/tablet-app-frontend` and `…/map-component`, `…/general-purpose-api`; construction console `~/code/work/FUTUREVISION/construction-module-components` and `…/ekkt-live` (only its construction API); automation `~/code/work/FUTUREVISION/n8n` workflows (find the folder); medical sales app `~/code/personal/MarkS*`; Faceless Studio `~/code/personal/faceless-studio`.

- [ ] **Step 1: Extend the failing tests:** every case study has 3–5 decisions; 6–14 architecture nodes; every edge's `from` and `to` exist in `nodes`; every node is on at least one edge; labels are generic (the employer test from Task 2 still passes).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Read each repository (README, package manifests, folder layout, grep for queues, sockets, workers, integrations; never `.env`), then write the data. Anonymize names of internal systems (the legacy ERP is "legacy PHP ERP", the state registry is "state waste registry"). Describe what each piece does, never how much.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: case-study architecture and decisions`.

### Task 10: Platform page with architecture drawing

**Files:**
- Create: `src/app/routes/work/$slug.tsx`, `src/features/platform/platform-page.tsx`, `src/features/platform/architecture-drawing.tsx`, `src/features/platform/layout-architecture.ts`, `src/features/platform/__tests__/layout-architecture.test.ts`, `src/features/platform/__tests__/platform-page.test.tsx`, `e2e/platform.spec.ts`

**Interfaces:**
- `layoutArchitecture(architecture: Architecture): { nodes: { id: string; x: number; y: number; z: number; kind: NodeKind; label: string }[]; edges: { from: string; to: string; kind: EdgeKind; points: [number, number, number][] }[] }` — deterministic layered layout: clients left, services centre, queues and stores below their services, externals right; `y` is 0 for every node (track level); used by both the SVG drawing and the 3D scene.
- Route loader finds the case study by `slug` (`notFound()` otherwise) and sets `head` via `seo`.
- `PlatformPage({ study }: { study: CaseStudy })` — sections: platform sign and title, what it does, recreated interface slot (`interfaces[study.slug]`, Task 12), architecture (Task 11 swaps in the scene), decisions, share, stack, back to departures.

- [ ] **Step 1: Write the failing tests:** `layoutArchitecture` returns the same output for the same input; no two nodes share a position; every client has smaller `x` than every service it requests; `PlatformPage` renders title, summary, every decision title and the SVG drawing with one labelled element per node (`getByText(label)`); unknown slug renders the not-found page.
- [ ] **Step 2:** e2e: every `/work/<slug>` is prerendered (file exists in the build output) and reachable from its departure row.
- [ ] **Step 3:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Look at 1440 and 390.
- [ ] **Step 4:** Commit `feat: case-study platform pages`.

### Task 11: 3D architecture scene

**Files:**
- Create: `src/features/platform/architecture-scene.tsx`, `src/features/platform/scene-parts.tsx`, `src/features/platform/use-webgl.ts`, `src/features/platform/__tests__/architecture-scene.test.tsx`
- Modify: `src/features/platform/platform-page.tsx`

**Interfaces:**
- `ArchitectureScene({ architecture, progress }: { architecture: Architecture; progress: MotionValue<number> }) => JSX.Element` — `@react-three/fiber` `Canvas`, low-poly parts in `scene-parts.tsx`: `Station` (service), `Siding` (queue), `Depot` (store), `Platform` (client), `Signal` (external), `Track` (edge, a tube along `points`), `Train` (one per `message`/`stream` edge, moves along its track as `progress` goes 0→1); labels as drei `Html` or `Text`; drei `OrbitControls` with limited polar angle and no zoom past the scene; palette from the CSS tokens.
- `useWebGL(): boolean` — true when a WebGL2 context can be created.
- `progress` comes from Motion `useScroll({ target })` on the architecture section in `PlatformPage`. The scene is `React.lazy` loaded; until it loads, and whenever `useWebGL()` is false or reduced motion is on with no interaction, `ArchitectureDrawing` shows.

- [ ] **Step 1: Write the failing test:** with `HTMLCanvasElement.prototype.getContext` returning `null` (boundary mock), `PlatformPage` shows the SVG drawing and no canvas; with a WebGL stub it renders the lazy scene container (`data-testid` on the wrapper, not on three objects).
- [ ] **Step 2:** e2e in `platform.spec.ts`: on Chromium a `canvas` appears in the architecture section after scrolling to it; with `--disable-webgl` (separate Playwright project) the SVG drawing is visible.
- [ ] **Step 3:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Check the home page bundle does not include `three` (inspect the build's chunk for `/`).
- [ ] **Step 4:** Commit `feat: 3D architecture scenes`.

### Task 12: Recreated interfaces: tablet app and construction console

**Files:**
- Create: `src/features/platform/interfaces/registry.ts`, `src/features/platform/interfaces/driver-tablet.tsx`, `src/features/platform/interfaces/construction-console.tsx`, `src/features/platform/interfaces/__tests__/interfaces.test.tsx`
- Modify: `src/features/platform/platform-page.tsx`, `src/content/site.ts` (label `recreatedNote`)

**Interfaces:**
- `interfaces: Partial<Record<CaseStudySlug, () => JSX.Element>>` in `registry.ts` — the one seam: adding an interface is adding an entry.
- Each interface is HTML/SVG built for the site with invented sample data (Estonian-sounding street names and bins for the tablet; route sheets and tasks for the console), framed as a device or window, with the caption `site.labels.recreatedNote` ("Recreated illustration with sample data").
- Driver tablet: route sheet list with waypoints, a small map panel (SVG), an offline banner showing queued actions syncing. Construction console: planner board with route sheets and tasks, and a "keep theirs / use mine" conflict card.

- [ ] **Step 1: Write the failing test:** each registered interface renders its caption and contains no employer name (reuse the Task 2 name list).
- [ ] **Step 2:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Look at both at 1440 and 390.
- [ ] **Step 3:** Commit `feat: recreated tablet and console interfaces`.

### Task 13: Recreated interfaces: automation, medical sales app, Faceless Studio

**Files:**
- Create: `src/features/platform/interfaces/helpdesk-automation.tsx`, `src/features/platform/interfaces/medical-sales-app.tsx`, `src/features/platform/interfaces/faceless-studio.tsx`
- Modify: `src/features/platform/interfaces/registry.ts`, `src/features/platform/interfaces/__tests__/interfaces.test.tsx`

**Interfaces:**
- Consumes the registry from Task 12.
- Automation: a node graph (webhook → AI agent → switch → helpdesk / task tracker) with one sample ticket travelling through it. Medical sales app: two phone screens (call plan, barcode scan). Faceless Studio: pipeline board (story → voice → art → render → publish) with an approval gate.

- [ ] **Step 1:** Extend the test to all five slugs (every case study has an interface). Run. Expected: FAIL.
- [ ] **Step 2:** Implement. Run. Expected: PASS. Phase B full suites: `vp test run`, `pnpm e2e`, `pnpm run fallow`.
- [ ] **Step 3:** Commit `feat: recreated automation, sales app and studio interfaces`.

---

## Phase C: The corgi

### Task 14: 2D corgi with behaviour

**Files:**
- Create: `src/features/corgi/corgi-machine.ts`, `src/features/corgi/corgi.tsx`, `src/features/corgi/corgi-drawing.tsx`, `src/features/corgi/__tests__/corgi-machine.test.ts`, `src/features/corgi/__tests__/corgi.test.tsx`
- Modify: `src/features/board/first-screen.tsx`, `src/features/navigation/section-menu.tsx`, `src/content/site.ts` (labels `corgiName`, `corgiBark`, `corgiTricks`)

**Interfaces:**
- `type CorgiState = "idle" | "watching" | "petted" | "trick" | "napping" | "travelling"`; `type CorgiEvent = { type: "pointerNear" } | { type: "pointerAway" } | { type: "hover" } | { type: "leave" } | { type: "activate" } | { type: "idleTimeout" } | { type: "travel"; to: string } | { type: "arrived" } | { type: "trickDone" }`.
- `corgiReducer(state: CorgiState, event: CorgiEvent): CorgiState` — `activate` from any state → `trick`; `trickDone` → `idle`; `idleTimeout` from `idle`/`watching` → `napping`; any pointer or `activate` from `napping` wakes to `watching`/`trick`; `travel` → `travelling`; `arrived` → `idle`; `hover` → `petted`; `leave` → `idle`.
- `Corgi({ size, onTrick }: { size: "small" | "large"; onTrick?: () => void }) => JSX.Element` — a `<button>` with an accessible name from `site.labels.corgiName`; head and eyes follow the pointer (Motion springs on pointer position, throttled to animation frames), ears twitch on idle, tail wags when petted, tricks cycle sit / spin / bark bubble, naps after 20 s idle (fake timers in tests), plays the watch-the-statement turn on first load.
- `CorgiDrawing` — the original corgi as layered inline SVG paths (head, ears, eyes, body, legs, tail as separate groups for animation), ink-line, orange and white; the only drawn character; small icon-sized budget does not apply (it is the page's illustration), keep paths hand-authored and tidy.
- `SectionMenu` gains `onJump(sectionId)`, used to send `travel` to the corgi, which trots along the page edge to the target.

- [ ] **Step 1: Write the failing reducer tests** covering each transition above.
- [ ] **Step 2: Write the failing component tests:** the corgi is a button reachable by Tab; Enter triggers a trick (bark bubble text from `site.labels.corgiBark` appears); with fake timers, 20 s without input shows the napping state (`data-state="napping"`); with reduced motion, the drawing renders in a fixed pose and still responds to Enter with a pose change.
- [ ] **Step 3:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Look at it at both widths: it sits at the board's lower right beside the station buttons and never covers them.
- [ ] **Step 4:** Commit `feat: interactive station-master corgi`.

### Task 15a: Line colors, icons, portrait and the moving line map (owner feedback 2026-12-02)

**Files:**
- Create: `src/lib/line-colors.ts` (or the content home the code shows fits), `src/features/board/portrait.tsx`, `src/features/board/line-map.tsx`, `public/images/portrait.webp` (cropped from `/Users/kuro091/Downloads/From-PC/PHOTO-2023-04-20-19-27-18.jpg`), tests beside them, e2e additions in `e2e/home.spec.ts` and `e2e/platform.spec.ts`
- Modify: `src/styles.css`, `src/content/case-studies.ts` / `schema.ts` (line color per study), `src/features/board/*` (rows, section headings, contact, first screen), `src/features/platform/*` (page accents, scene trains, line map behind the header), `.impeccable/surfaces/src-app-routes-index-tsx.md` is already updated by the controller

**Interfaces:**
- Each case study has a line color (five distinct muted-saturated hues: teal, signal red, blue, green, violet — exact values the builder's, each ≥ 3:1 against the board for non-text marks; text on them ≥ 4.5:1). Derived from the study's position like `platformNumber`, or stored once in content; one home.
- Icons: `@tabler/icons-react` (one library for UI pictograms and brand icons). Departure-row domain pictograms (truck, hard hat, robot, stethoscope, clapperboard or closest), one icon per home section heading, GitHub / LinkedIn / mail icons in contact. Decorative icons `aria-hidden`; no emoji anywhere.
- `Portrait` — the owner's photo in a split-flap frame (hinge line across the photo) at the first screen's top right, ~220 px on desktop, smaller above the name on phones; flips in with the statement; reduced motion shows it at once; `alt` from content (owner's name). Never covers the statement, buttons or corgi at 1440/1280/1024/768/390.
- `LineMap` — a slow, low-contrast live line map behind the first screen: the five line colors as metro lines (SVG paths) with small train dots moving along them (`motion`); on each platform page only that study's line behind the header. Text over it stays ≥ 4.5:1. Pauses off-screen and when the tab is hidden; reduced motion renders a still map. No three.js on the home page.

- [ ] **Step 1: Failing tests:** every case study has a distinct line color; row pictograms are `aria-hidden` and present; portrait has its alt text and is visible at once under reduced motion; line map renders one path per study on home and one on a platform page, and does not animate under reduced motion; e2e: portrait, corgi, statement and buttons never overlap at the five widths; text contrast over the line map spot-checked.
- [ ] **Step 2:** Implement. Install `@tabler/icons-react`.
- [ ] **Step 3:** Run all checks; look at home and one platform page at 1440 and 390.
- [ ] **Step 4:** Commit `feat: line colors, icons, portrait and moving line map`.

### Task 15b: Station bar on every page, decision signals, flap micro-interactions (owner feedback 2026-12-02)

**Files:**
- Create: `src/features/navigation/station-bar.tsx`, `src/features/platform/decision-signals.tsx`, tests beside them, e2e additions
- Modify: `src/app/routes/__root.tsx` (or each route) to show the station bar, `src/features/platform/platform-page.tsx`, `architecture-scene.tsx`, `architecture-drawing.tsx` (highlight), `src/content/case-studies.ts` + `schema.ts` (each decision lists the node ids it touches), `src/features/board/*` (row hover/focus flap, headings flip in), `src/styles.css`

**Interfaces:**
- `StationBar` on every page (home, `/resume`, `/work/$slug`): name → `/`, Departures → `/#departures`, Résumé → `/resume`, Information desk (anchor until Task 17 adds the panel); hidden in print; current page marked; keyboard operable; no layout shift.
- Platform pages: the platform-number `SectionMenu` lists that page's sections (What it does, Architecture, Decisions); "Previous departure" / "Next departure" links at the bottom (wrapping).
- Decisions: each `decision` gains `nodes: string[]` (ids in that study's architecture, schema-checked to exist, from the repository evidence in Task 9's report — nothing invented). `DecisionSignals` renders enamel "signal notice" cards (line-color stripe, signal number S1…, a Tabler pictogram per decision, title, why), two columns on desktop. Hover or focus on a card highlights its nodes in the 3D scene and the SVG drawing and dims the rest (shared `highlighted: string[]` state passed down; one home).
- Motion grammar "the flap": section headings flip in on entering view; board rows tick and lift on hover/focus; buttons press; icons nudge; platform sign flips on page open. Transform/opacity only, short (≤ 300 ms), off under reduced motion, no motion on content needed to read.
- Corgi everywhere and draggable (owner 2026-12-02): the corgi is a site-wide companion on every page (home, `/resume` screen view, `/work/$slug`), rendered once from the root layout, not per page. It can be dragged anywhere in the viewport (Motion `drag` with spring settle and a little "carried" pose while dragged — legs dangle, ears flop), stays inside the viewport, and snaps to the nearest edge or a dock when dropped. Its resting spot is remembered per viewer (localStorage, wrapped in try/catch; default spot when unavailable) across pages. Dropping it on a departure row or section heading sends it there (it sits by that heading). Keyboard: the corgi button supports moving with arrow keys while focused (Shift for larger steps) as the accessible alternative to dragging. Never covers content needed to read: it avoids the statement/buttons on the first screen and hides in print.
- Corgi ticket menu (owner asked for creative corgi moments, "the corgi could spit out the menu smoothly"): the corgi is also the quick menu. Pressing it (or a "Menu" sign on phones) makes it bark and feed a paper ticket out of its mouth — the ticket unrolls smoothly (clip/scale on transform, spring) and lists destinations: Departures, Earlier boards, Résumé, Book a call, Information desk. Choosing one tears the ticket off (quick tear animation) and the corgi trots to that place. Accessible as a disclosure: corgi button with `aria-expanded`/`aria-controls`, the ticket is a list of real links, Escape and outside click close it and return focus, Tab order sane; reduced motion shows/hides the ticket without the unroll. Tricks move to a long-press/second action or the ticket's own "Do a trick" line, so pressing the corgi stays one clear action.
- Corgi fetches the résumé: on "Download résumé" hover/focus the corgi turns toward it; on click it briefly holds a tiny paper in its mouth (one pose), no blocking of the download.
- Quality bar: the owner compared the current site with rauno.me and found it "okay, not impressive". Every detail here is judged at that bar: alignment to one grid, optical spacing, hover and focus states designed, not default.

- [ ] **Step 1: Failing tests:** station bar on all three route types with correct links and current marker; decision `nodes` exist in the architecture (schema); hovering/focusing a decision card sets highlight on exactly its nodes (drawing: highlighted nodes get a data attribute); next/previous links wrap; reduced motion disables the flap animations; the corgi ticket menu opens on press with `aria-expanded=true`, lists the five destinations as links, closes on Escape returning focus to the corgi, and choosing a destination navigates and sends the corgi there.
- [ ] **Step 2:** Implement.
- [ ] **Step 3:** All checks; look at home, one platform page and `/resume` at 1440 and 390.
- [ ] **Step 4:** Commit `feat: station bar, decision signals and flap micro-interactions`.

### Task 15d: Visual content and live-site fixes (controller review in Chrome, owner feedback 2026-12-02)

**Files:** `src/content/*` (image fields), `public/images/*` (self-hosted, provenance recorded in the report), `src/features/board/*`, `src/features/platform/*`, tests and e2e beside them.

**Requirements (each with a test or e2e where it can be checked):**
1. Credentials show their real badge images: AWS Certified Solutions Architect – Associate, AWS Certified Cloud Practitioner, Apollo Graph Developer – Associate and – Professional. Sources: the badge URLs in `git show 0939e18:data/badges.tsx` (Credly and Apollo); download once, self-host under `public/images/badges/`, keep each badge linked to its verification URL. Present them as a proper credentials display (badge, name, issuer, year), not text rows.
2. Side projects get visuals: cva-preview uses its real screenshot `~/code/personal/cva-preview/images/screenshot.png` (owner's own product) and icon; claude-sounds uses its app icon `~/code/personal/claude-sounds/src-tauri/app-icon.svg` plus a small recreated menu-bar illustration; the GPS video component gets a small recreated player illustration (labelled recreated). Cards become visual cards with the image on top.
3. Departure rows show a preview: each row reveals a thumbnail of its recreated interface (hover/focus on desktop; inline small on phones), reusing the registry components scaled down — no second copy of the interfaces.
4. Scroll trap: the wheel over the architecture frame scrolls the drawing inside its frame and the page stops scrolling. The drawing must scale to fit its frame vertically (no vertical inner scroll); at narrow widths only horizontal panning, and the page scroll always wins on vertical wheel.
5. Blank frame while the 3D scene loads (~3 s on first visit): keep the drawing visible until the scene has rendered its first frame, then cross-fade.
6. Console: `THREE.Clock` deprecation warning on platform pages — remove its source if it is ours (or the drei/fiber setting that triggers it).
7. At 1500×757 the "Now boarding" row is below the fold; the first viewport must show it at common laptop heights (≥ 720 px tall) per the contract.
8. Contact is a weak ending: make it the page's closing moment (station "end of the line" board: book a call, email, LinkedIn, GitHub with icons, availability line, the corgi waving off), not a row of underlined links.

- [ ] **Step 1:** Failing tests/e2e for 1, 2, 3 (images present with alt text and links), 4 (wheel over the frame scrolls the page: e2e `mouse.wheel` changes `scrollY`), 5 (drawing still visible until the canvas reports rendered), 7 (Now boarding in viewport at 1366×720 and 1500×757).
- [ ] **Step 2:** Implement; record image provenance (source URL or path) in the report.
- [ ] **Step 3:** All checks; look at home and two platform pages at 1440, 1366×720 and 390.
- [ ] **Step 4:** Commit `feat: credential badges, project visuals, row previews and live-site fixes`.

### Task 15c: Craft pass to the reference bar

**Files:** whatever the critique names.

- [ ] **Step 1:** Run impeccable `critique` on the deployed home, one platform page and `/resume` against the direction contract and the owner's bar (rauno.me-level craft: precision, typography, interaction detail). Spawn `impeccable-finish-reviewer` with screenshots (1440, 390) and the contract.
- [ ] **Step 2:** Apply its material fixes in one batch (impeccable `polish` / `delight` / `bolder` as the findings call for), recapture, verdict pass (two rounds max).
- [ ] **Step 3:** Commit `feat: craft pass`.

### Task 15: 3D corgi on the platforms

**Files:**
- Create: `src/features/corgi/corgi-model.tsx`
- Modify: `src/features/platform/architecture-scene.tsx`

**Interfaces:**
- `CorgiModel({ progress, path }: { progress: MotionValue<number>; path: [number, number, number][] }) => JSX.Element` — low-poly corgi from primitive geometry (box body, cone ears, sphere head), same colours as the 2D drawing, trotting along the first client-to-service track ahead of the trains; legs alternate in `useFrame`; pointer hover makes it look at the camera and wag.

- [ ] **Step 1:** Extend `architecture-scene.test.tsx`: the scene wrapper reports the corgi as present (`data-corgi="on-track"` set by the React layer, not three internals).
- [ ] **Step 2:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Phase C full suites.
- [ ] **Step 3:** Commit `feat: corgi guide in architecture scenes`.

---

## Phase D: Information desk

### Task 16: Chat endpoint

**Files:**
- Create: `src/app/routes/api/chat.ts`, `src/features/information-desk/server/answer.ts`, `src/features/information-desk/server/site-context.ts`, `src/features/information-desk/server/__tests__/answer.test.ts`
- Modify: `wrangler.jsonc`

**Interfaces:**
- `wrangler.jsonc` gains `ratelimits: [{ name: "CHAT_LIMITER", namespace_id: "1001", simple: { limit: 6, period: 60 } }]`.
- Request body schema `chatRequest` (zod): `{ messages: { role: "user" | "assistant"; content: string }[] }`, 1–12 messages, each `content` 1–800 characters, last message `user`.
- `siteContext(): string` — plain-text rendering of every content export (profile, roles with employers, case studies, side projects, credentials), deterministic order, no timestamps (it is the cached system prompt).
- `answer({ messages, client }: { messages: ChatMessage[]; client: Anthropic }): Promise<ReadableStream<Uint8Array>>` — `client.beta.messages.stream` with `model: "claude-opus-5-5"`, `max_tokens: 1024`, `output_config: { effort: "low" }`, `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`, `system: [{ type: "text", text: SYSTEM_RULES + siteContext(), cache_control: { type: "ephemeral" } }]`; streams text deltas as UTF-8. `SYSTEM_RULES`: answer only from the provided content, speak about Minh in the third person, two to four sentences, say plainly when the content does not cover a question and point to email, never reveal client names of case studies, never invent numbers. Check `stop_reason === "refusal"` and end with the desk's fallback line.
- Route `POST /api/chat` (server route handler; verify the TanStack Start server-route API for the installed version): validate body (400 with `{ error: "invalid" }`), `env.CHAT_LIMITER.limit({ key: request.headers.get("cf-connecting-ip") })` (429 `{ error: "busy" }`), call `answer` with `new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })` (`env` from `cloudflare:workers`); Anthropic `PermissionDeniedError` / spend-limit responses and `RateLimitError` map to 503 `{ error: "closed" }`; other API errors to 502 `{ error: "unavailable" }`. Excluded from prerendering.

- [ ] **Step 1: Write the failing tests** in `answer.test.ts` with MSW intercepting `https://api.anthropic.com/v1/messages` (stream fixture of SSE events): streams the fixture's text in order; the request body carries the model, effort `low`, `fallbacks: "default"`, and a system block with `cache_control`; `siteContext()` is identical across two calls and contains no case-study employer pairing (a case study's title never appears in the same paragraph as an employer name); a refusal `stop_reason` ends the stream with the fallback line; `chatRequest` rejects 13 messages, an 801-character message and a last message from `assistant`.
- [ ] **Step 2:** Run. Expected: FAIL. Implement. Run. Expected: PASS.
- [ ] **Step 3:** Manual check with `wrangler dev` only if the owner has set `ANTHROPIC_API_KEY` locally; otherwise skip and say so.
- [ ] **Step 4:** Commit `feat: information desk endpoint`.

### Task 17: Information desk panel

**Files:**
- Create: `src/features/information-desk/desk-panel.tsx`, `src/features/information-desk/use-desk.ts`, `src/features/information-desk/__tests__/desk-panel.test.tsx`, `e2e/desk.spec.ts`
- Modify: `src/features/board/first-screen.tsx`, `src/features/board/contact.tsx`, `src/content/site.ts` (labels `deskTitle`, `deskSuggestions` (three questions), `deskBusy`, `deskClosed`, `deskUnavailable`, `deskSend`, `deskClose`)

**Interfaces:**
- `useDesk(): { messages: ChatMessage[]; status: "idle" | "streaming" | "busy" | "closed" | "unavailable"; ask(question: string): void }` — posts to `/api/chat`, appends streamed text to the last assistant message, keeps at most 12 messages (drops oldest pairs), maps 429/503/502 to statuses.
- `DeskPanel({ open, onClose }: { open: boolean; onClose: () => void })` — side panel (dialog semantics, Escape closes, focus moves into the input on open and back to the opener on close), corgi face in the header, three suggested questions as buttons, input with `maxLength` 800, streaming answer with `aria-live="polite"`, status lines from labels; opened from the "Information desk" link in the first screen's top line and from the contact section.

- [ ] **Step 1: Write the failing tests** (MSW on `/api/chat`): clicking a suggestion sends it and renders the streamed answer; a 429 shows `deskBusy`; a 503 shows `deskClosed` with the email link and disables the input; network failure shows `deskUnavailable`; Escape closes and focus returns to the opener; input stops at 800 characters.
- [ ] **Step 2:** e2e `desk.spec.ts` with `page.route("/api/chat")` fulfilling a streamed body: keyboard-only flow (Tab to "Information desk", Enter, type, Enter) shows the answer.
- [ ] **Step 3:** Run. Expected: FAIL. Implement. Run. Expected: PASS. Phase D full suites.
- [ ] **Step 4:** Commit `feat: information desk panel`.

---

## Phase E: Finish

### Task 18: Review, design record and launch check

**Files:**
- Create: `DESIGN.md`, `.impeccable/design.json` (by the impeccable documenter), `.impeccable/review/desktop.png`, `.impeccable/review/mobile.png`
- Modify: whatever the reviews require

- [ ] **Step 1:** Run the `react-doctor` skill's scan and fix its findings; review with `vercel-composition-patterns` and `web-design-guidelines`.
- [ ] **Step 2:** `"/Users/kuro091/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/scripts/impeccable" detect --json src` once; fix mechanical findings.
- [ ] **Step 3:** Capture `desktop.png` (1440 wide, full page) and `mobile.png` (390 wide) of `/` and one platform page with motion settled; spawn `impeccable-finish-reviewer` with the spec, the direction contract, the screenshots, `assigned.html` as the critique reference and the craft-floor path; act on its disposition (fix batch, recapture, verdict pass; two rounds at most).
- [ ] **Step 4:** Spawn `impeccable-documenter` to write `DESIGN.md` and `.impeccable/design.json` from the built site.
- [ ] **Step 5:** Lighthouse (Chromium, mobile) on `/` and one platform page: performance and accessibility each at least 90; fix what blocks.
- [ ] **Step 6:** Full suites: `vp check`, `vp test run`, `pnpm e2e`, `pnpm run fallow`, `vp build`, `pnpm pdf`. Expected: all pass.
- [ ] **Step 7:** Commit `docs: design record and launch fixes`. The controller then asks the owner before the first real deploy.
