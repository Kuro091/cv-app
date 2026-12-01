# CV site rebuild: design

Date: 2026-12-02. Product truth lives in `PRODUCT.md`; the visual direction contract lives in `.impeccable/surfaces/src-app-routes-index-tsx.md`. This document joins them into what gets built.

## Intent

Luu Cong Minh's CV site (repository `Kuro091/cv-app`) does not reflect his skills and does not attract hirers: generic copy, a cat avatar, 2022 hobby projects, none of his real work. Rebuild it from scratch so that:

- a recruiter for a remote senior full-time role gets who he is, how he works and where he works now in about 20 seconds, then downloads the résumé;
- a client looking for an AI-automation or full-stack contractor reads case studies of real systems and books a call.

The personal brand: he cares how code is structured, not only that it works. The first page says this in one plain statement and stays simple.

## Goals

- First screen: name, the statement, current role, "Book a call", "Download résumé". Nothing else competes.
- Five case studies of real systems, anonymized, each with a recreated interface and an interactive 3D architecture scene.
- An "Ask about my work" chat that answers only from the site's content.
- A station-master corgi mascot, animated and interactive, as the page's personality.
- One source of content for the site, the `/resume` page and the PDF.
- Fast and indexable: every page prerendered to HTML with proper title, description and link-preview tags.

## Non-goals

- A blog, CMS, admin panel or analytics dashboard.
- Multiple languages (English only; content structure must not block adding one later).
- Real screenshots of client software.

## Anti-goals (fails even if it works)

- Looks like a template developer portfolio (sticky left profile column, dark navy, gradient blobs, equal card rows).
- Corporate and bland.
- Walls of text like the PDF.
- Any metric (percentages, counts): the owner judged the PDF's numbers unreliable.
- Any client name on a case-study page, or anything that ties a case study to a named company.
- 3D or motion that slows the 20-second skim or blocks reading; the page must read fully with JavaScript animation off.

## Constraints

- Stack and structure follow the owner's React stack (`react-app-stack` skill): Vite+ (`vp`), React 19 + React Compiler, TanStack Router file-based routes, Tailwind 4 + `cva` + `cn`, zod v4, Playwright, Vitest, fallow, oxlint rules from that skill (no barrel files, no type assertions, no JSX literals, kebab-case files, complexity ≤ 15).
- Libraries before hand-rolling, checked against the installed version's API and the latest release.
- Content comes only from `PRODUCT.md` evidence: the PDF facts, and the repository survey of the five chosen systems. No invented claims, testimonials or numbers.
- Never read, copy or publish `~/code/_loose-from-WORKING` or the loose files at the top level of `~/code/work/FUTUREVISION` (they hold secrets). The project repositories inside `~/code/work/FUTUREVISION` may be read to draw architecture and decisions (my call; the owner's concern was the secret files). The medical sales app's repository is `~/code/personal/MarkS`.
- The corgi is original. The wallpaper the owner showed is another artist's work and is reference for mood only.
- UI copy: full words, no abbreviations, no emojis.

## Approaches considered

**Framework**
1. **TanStack Start, every route prerendered, one server function for chat** (chosen by the owner). Same stack as his current work, so the site doubles as a sample of it; static output.
2. Astro: the best fit for a content site and the least JavaScript, but a stack unrelated to his work.
3. Next 16 static export: familiar, but upgrading this codebase costs as much as a rewrite and keeps its heavy dependencies.

**3D architecture scenes**
1. **react-three-fiber + drei, low-poly geometry built in code, one shared scroll timeline** (my call). Real 3D that the visitor can orbit; scenes are data-driven from content.
2. CSS 3D transforms only: light, but cannot carry trains moving on tracks or orbiting.
3. Spline or exported GLB scenes: faster to sculpt, but a black box outside the content model and heavier to load.

**Corgi**
1. **Original SVG drawn in code, animated with Motion; a matching low-poly corgi in the 3D scenes** (owner chose "draw it in code").
2. Rive state machine: the best tool for interactive characters, but needs authoring in the Rive editor by a person.
3. Lottie: plays authored animations, weak at live interaction.

## Decisions

### Structure

```
src/
  app/routes/        __root.tsx (head, layout, floating menu), index.tsx, resume.tsx, work/$slug.tsx
  content/           profile, statement, experience, case studies, side projects, certifications; zod-validated at build
  features/
    board/           split-flap board, rows, flip animation
    platform/        case-study page shell and 3D architecture scene
    corgi/           2D SVG corgi, behaviour state machine, 3D corgi
    information-desk/ chat panel and its server function
    resume/          print layout
  components/ui/     primitives only (button, tag, section heading)
  lib/               cn, generic helpers
```

Import direction `app → features → content → lib`, one fallow zone per folder. All copy lives in `src/content/`. A case study is one content entry; `work/$slug` renders it, so adding one is adding data.

### Visual world: Departures Hall (chosen by the owner)

The career is a split-flap departure board; every system is a departure; every case study is a platform. Board black ground, charcoal flaps with a hinge line, warm white flap ink, amber only for "now" and the primary action, dimmed grey for archived. Condensed signage capitals for flaps and signs, a plain readable sans for body. The full contract, first viewport included, is in the surface brief; the picked first-screen sketch is `.impeccable/mocks/decision/assigned.html`.

### Pages

- **Home `/`**
  1. First screen as in the contract: statement flips in once on load, corgi watches it land, "Now boarding" row for the current role.
  2. Departures: one board row per case study (period, what it is, main stack, status: Now / Live / Archived). Selecting a row goes to its platform.
  3. Earlier boards: older roles further down (scrolling down travels back in time), same row format.
  4. Side projects as small rows or signs.
  5. Certifications and education.
  6. Information desk (chat) and contact: book a call, email, LinkedIn, GitHub.
- **Platform `/work/$slug`**: what the system does for its users, the recreated interface, the 3D architecture scene (services as stations, queues as sidings, messages as trains moving with scroll, corgi trotting ahead), the key structural decisions and why, his share of the work, stack. Short paragraphs; the scene and the interface carry the weight.
- **Résumé `/resume`**: print-styled layout of the same content; the downloadable PDF is printed from it.
- **Floating section menu**: platform-number signs on the right edge (bottom bar on phones) on every page; current section in amber.

### Case studies (chosen by the owner)

1. Offline-first driver tablet app (waste-logistics company).
2. Construction office console embedded in a legacy PHP ERP (same company).
3. AI helpdesk and back-office automation with n8n and Azure OpenAI (same company plus one other client).
4. Sales app for medical-device sales representatives.
5. Faceless Studio (own product, named).

Side-project tiles: cva-preview, claude-sounds, a GPS-video web component. Details and his share of each are in `PRODUCT.md`. Each recreated interface is HTML/SVG built for the site with invented, labelled demonstration data; each architecture is drawn from the real repository structure, anonymized.

### Names, dates and location

- Employers are named on the experience boards, `/resume` and the PDF (owner's decision): Ekkt Group, Compass, Boston Scientific, Codemetrics, Upp Global Technology, FPT Software. Case-study pages stay anonymous ("an Estonian waste-logistics company") and do not link to a named employer row; the board row for a case study shows the system, not the company.
- Role periods come from the PDF (my call): commit date ranges differ and are not employment dates. Codemetrics and Compass appear as rows on the earlier boards. Location: Hanoi, Viet Nam, remote.
- Every content file is a draft the owner reviews before launch.

### Corgi behaviour

Idle breathing and ear twitches; eyes and head follow the cursor; hover pets it (tail wag, squint); click does a trick (sit, spin, bark bubble); idle for a while and it naps; it trots to the platform the menu jumps to; it is the face of the information desk. It is a real button for keyboard users, and reduced motion keeps poses without travel. Behaviour is a small state machine (idle, watching, petted, trick, napping, travelling).

### Information desk (chat)

- A panel opened from the desk sign or the corgi, with three suggested questions.
- A TanStack Start server function on Cloudflare Workers calls the Claude API with the site content as context; answers only from that content and says so when it does not know.
- Streaming responses. Per-visitor rate limit with Cloudflare's rate-limiting binding. The monthly spending cap is set in the Anthropic console (owner's decision); when the API refuses, the desk shows "closed" with an email link. No spend stored in the app.
- The API key lives in Cloudflare's secret store, never in the repository.
- Model and SDK usage decided in the plan with the `claude-api` skill.

### Quality bars

- First screen readable and usable before any 3D loads; 3D scenes load per platform, not on the home page's critical path.
- Works with reduced motion and with WebGL unavailable (scene falls back to a static drawing of the same architecture).
- Keyboard navigation through board rows, menu, corgi and chat.
- Lighthouse performance and accessibility checked on home and one platform page.

### Hosting

Cloudflare Workers serve the prerendered pages and the chat function (owner's decision), replacing the S3 + CloudFront sync in `.github/workflows/deploy.yml`. Domain: `minhlc.me` (the repository's homepage setting), used for canonical URLs and link previews. The PDF is printed from `/resume` with Playwright during the build (my call).

## Left open

- **Booking service** behind "Book a call": built as one configurable link.
- **Statement wording.** Draft: "I build systems that stay easy to change." The board lays out whatever text is chosen.
- Phone number and birthday on the site (proposal: neither).
- Moving DNS for `minhlc.me` to Cloudflare, or pointing it there: needs the owner's registrar login.

## Left to the builder

Exact palette values, fonts within the contract, flap timing, scene geometry, corgi drawing, demonstration data, copy drafts for owner review, test scope, deployment workflow details.
