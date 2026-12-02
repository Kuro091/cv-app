import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

const GENERATED_FILES = [
  "dist/**",
  ".wrangler/**",
  "src/app/routeTree.gen.ts",
  "worker-configuration.d.ts",
  "playwright-report/**",
  "test-results/**",
];

const SERVER_TESTS = "src/**/server/**/*.test.ts";

export default defineConfig({
  plugins: [
    // Unit tests run outside the Workers runtime; its plugin breaks the test runner's worker startup.
    !process.env.VITEST && cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      srcDirectory: "src",
      router: { routesDirectory: "app/routes", generatedRouteTree: "app/routeTree.gen.ts" },
      prerender: {
        enabled: true,
        crawlLinks: true,
        // Files such as the résumé PDF ship as they are, and a section link would render its page twice.
        filter: ({ path }) => !/\.\w+$/.test(path) && !path.includes("#"),
      },
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  // Tests resolve the 3D packages' ES module builds; their CommonJS builds load the deprecated CommonJS three.
  resolve: { tsconfigPaths: true, ...(process.env.VITEST && { mainFields: ["module"] }) },
  test: {
    // Run through Vite rather than Node, so the module field above applies; none of these ship an exports map.
    server: { deps: { inline: [/@react-three\//, "maath", "three-stdlib"] } },
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: [SERVER_TESTS],
          environment: "jsdom",
          setupFiles: ["src/testing/setup-tests.ts"],
        },
      },
      // Worker code has no DOM, and the Anthropic client refuses to start where it finds one.
      { extends: true, test: { name: "server", include: [SERVER_TESTS], environment: "node" } },
    ],
  },
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    // Product and design docs keep their authored Markdown layout.
    ignorePatterns: [...GENERATED_FILES, "docs/**", "*.md", ".impeccable/**"],
  },
  lint: {
    ignorePatterns: GENERATED_FILES,
    plugins: ["typescript", "unicorn", "oxc", "react", "jsx-a11y", "import", "vitest"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "react/rules-of-hooks": "error",
      "react/exhaustive-deps": "error",
      "import/no-cycle": "error",
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "oxc/no-barrel-file": ["error", { threshold: 0 }],
      "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "typescript/no-non-null-assertion": "error",
      "typescript/no-unsafe-type-assertion": "error",
      "typescript/no-unnecessary-condition": "error",
      complexity: ["error", 15],
      "vitest/consistent-test-it": ["error", { fn: "test" }],
      "vitest/no-restricted-vi-methods": [
        "error",
        {
          mock: "Mock only boundaries (HTTP, storage, timers, browser APIs), never our own modules.",
          doMock:
            "Mock only boundaries (HTTP, storage, timers, browser APIs), never our own modules.",
          unmock:
            "Mock only boundaries (HTTP, storage, timers, browser APIs), never our own modules.",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "page",
          property: "waitForTimeout",
          message: "Wait for a state, or drive time with page.clock.",
        },
      ],
      "react/jsx-no-literals": [
        "error",
        {
          noStrings: true,
          ignoreProps: true,
          restrictedAttributes: ["aria-label", "title", "placeholder", "alt"],
          // Separators and signs between content parts; alt="" marks a decorative image.
          allowedStrings: ["", " ", "·", "›", "/", "—", "–", "#", "●", "→", "+"],
        },
      ],
    },
    overrides: [
      // TanStack Router derives URLs from these file names ($param, __root).
      { files: ["src/app/routes/**"], rules: { "unicorn/filename-case": "off" } },
      { files: ["src/**/*.test.tsx"], rules: { "react/jsx-no-literals": "off" } },
    ],
    options: { typeAware: true, typeCheck: true },
  },
});
