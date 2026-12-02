# minhlc.me

Luu Cong Minh's portfolio and résumé, laid out as a station departures board: TanStack Start and React, prerendered and served from a Cloudflare Worker.

## Commands

- `pnpm run dev`: run the site locally.
- `pnpm run build` / `pnpm run preview`: build the prerendered site and serve the build.
- `pnpm run check`: format, lint and type check.
- `pnpm run test`: unit tests.
- `pnpm run e2e`: end-to-end tests in Playwright, against a fresh build.
- `pnpm run fallow`: dead code, architecture boundaries, duplication and complexity.
- `pnpm run worker-types`: regenerate the Worker types.
- `pnpm run pdf` / `pnpm run og`: render the résumé PDF and the share image from a build.
- `pnpm run deploy`: build, render the PDF and share image, and deploy with wrangler. Pushing to `main` does this in CI, after every check above.

## Turning the information desk on

The chat ("Information desk") is behind a build-time flag in `src/content/features.ts`. While it is off, nothing on the site links to it and `POST /api/chat` answers 404, so deploys need no Anthropic key.

1. Set the key as a Worker secret: `pnpm exec wrangler secret put ANTHROPIC_API_KEY` (paste it at the prompt; never commit it).
2. Set a monthly spend limit for that key's workspace in the Anthropic console. When it is reached the desk says it is closed and offers email.
3. Set `informationDesk: true` in `src/content/features.ts`.
4. Run `pnpm exec vp test run` and `pnpm e2e`. The desk's end-to-end tests run only while the flag is on.
5. Run `pnpm run worker-types --check`. A local `.dev.vars` holding the key makes `wrangler types` add it to `worker-configuration.d.ts`, which CI (with no such file) reports as drift. Generate the types without that file, or keep the key out of it.
6. Commit and push to `main`; the deploy workflow builds and ships it.

To turn it off again, set the flag back to `false`.
