# Project guide for agents

This guide complements [AGENTS.md](../AGENTS.md). Check the package manifests and existing code if
the guide and the repository differ.

## Project layout

- `search-parts/` contains the SharePoint Framework (SPFx) web parts, built with TypeScript, React,
  and webpack.
  - `src/webparts/` contains Search Box, Search Results, Search Filters, and Search Verticals. Their
    classes extend `src/common/BaseWebPart.ts`.
  - `src/dataSources/` contains the SharePoint Search and Microsoft Search providers.
    `src/providers/` contains suggestion providers.
  - `src/layouts/` contains result and filter layouts, templates, and result types.
  - `src/components/`, `src/controls/`, `src/helpers/`, and `src/services/` contain shared UI and
    behavior. `src/models/dynamicData/` defines data shared between connected web parts.
  - `src/loc/` contains localized strings and their type declarations. `config/` contains SPFx
    packaging and webpack configuration.
- `search-extensibility/` is the published `@pnp/modern-search-extensibility` package.
  `src/index.ts` exports its public interfaces and base classes.
- `docs/` contains the MkDocs documentation. `docs/extensibility/` describes extension points.
  `.github/workflows/` contains release and documentation workflows.

Do not edit generated output such as `lib/`, `lib-commonjs/`, `dist/`, `temp/`, or packaged solutions
by hand.

## Setup and commands

Each package has its own `package.json`, dependencies, and lockfiles. The manifests currently
require Node.js `>=22.14.0 <23` and specify `pnpm@11.9.0`. Restore dependencies in the package you
are working on with `pnpm install` when needed. Respect the repository's `.npmrc` configuration.
Both `pnpm-lock.yaml` and `package-lock.json` are tracked; keep them consistent with dependency
changes.

From `search-parts/`, with dependencies installed:

```bash
npx --no-install heft test
npx --no-install heft test --test-name-pattern 'describe or test name' --disable-code-coverage
npm run build
npm start
```

Heft compiles the source and runs Jest against `lib-commonjs/`. Use `--test-name-pattern` to select
test names and confirm the intended tests actually ran. Check the success count and target suite:
the reporter's total can include skipped tests, and a run with no matching tests can exit
successfully. In one current environment, `--test-path-pattern` ran the entire suite; verify its
behavior before relying on it as a filter.
`npm run build` runs production tests and packages the SPFx solution under `sharepoint/solution/`.
`npm start` starts the development server.

From `search-extensibility/`, use `npm run build` to compile the package. Its `npm test` script is
a failing placeholder, not a test suite. `search-parts` normally consumes the published package,
not the adjacent source directory. Build and link the local package when validating changes across
both projects; do not assume a local library edit is automatically used by the web parts. Linking
changes local or global package state, so get approval first and do not commit link-only changes.

For documentation, see [Building the Documentation](../docs/build-the-doc.md). The checked-in
workflows do not define a pull-request-triggered test job. Do not assume a PR has been tested by CI
without checking its actual results.

## Where to look when adding code

- **Web-part configuration and connections:** trace the property interfaces, manifests, defaults,
  dynamic-data payloads, and connected consumers. Existing pages may have saved older properties.
- **Search providers:** check the relevant provider's query, result mapping, filters, paging,
  permissions, and error handling. SharePoint Search and Microsoft Search are distinct providers.
  Unit tests do not establish live service behavior.
- **Microsoft Graph Toolkit (MGT):** MGT is retired and unsupported. Do not use it for new features
  or add MGT dependencies. For new Microsoft Graph-backed features, use supported alternatives,
  such as SPFx `MSGraphClientV3` and supported UI components. Preserve the existing MGT integration
  for compatibility unless a migration is agreed, and load it only when `useMicrosoftGraphToolkit`
  is enabled. See [Microsoft's migration guidance](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/use-microsoft-graph-toolkit).
- **Layouts and UI:** check the affected HTML or Handlebars and Adaptive Card templates, template
  data, theme handling, keyboard behavior, focus, and accessible labels. Apply the localization,
  lazy-loading, and template safety rules in the
  [Copilot review instructions](../.github/copilot-instructions.md).
- **Optional features and code splitting:** see [Load optional features on demand](#load-optional-features-on-demand).
- **Extensibility:** preserve exported contracts and compatibility with existing extensions.
  The package is intentionally decoupled from SPFx runtime dependencies; consult its
  [README](../search-extensibility/README.md) before changing that boundary.

Use an authorized non-production tenant and synthetic data for any agreed live-service checks.
Do not connect to a tenant, change tenant state, or publish artifacts without the user's approval.
When live verification is unavailable, state the gap and provide the steps a human can use to check
the change.

## Load optional features on demand

Every page that contains a web part downloads its entry bundle. Code that not every page or user
needs must go into an async webpack chunk. This includes optional layouts, data sources, editors,
pickers, property-pane controls, debug views, and feature-flagged integrations. Keep only the code
needed for the default render path in the entry bundle.

- Load the code with a dynamic `import()` at the point where the feature is selected, enabled, or
  opened. Do not add a static top-level import of the feature module or its dependencies.
- Name the chunk with a `webpackChunkName` comment prefixed `pnp-modern-search-`. Reuse an existing
  chunk name when the code always loads with that group, such as `pnp-modern-search-property-pane`.
- Use `import type` or interface-only imports when other code needs only the types.
- Use only async splitting. SPFx injects one entry script per web part, so initial or sync split
  chunks never load. See `search-parts/config/spfx-customize-webpack.js`.

Follow the existing patterns:

| Pattern | Example |
| --- | --- |
| Lazy React component with `React.lazy` and `Suspense` | `SearchFiltersWebPart.ts`, `SearchBoxWebPart.ts`, `DebugViewComponent.tsx` |
| Import selected implementation in a `switch` | `helpers/LayoutHelper.ts`, data sources in `SearchResultsWebPart.ts` |
| Load property-pane controls when the pane opens | `BaseWebPart.loadCommonPropertyPaneResources()`, `loadPropertyPaneResources()` overrides |
| Load a heavy rendering library when a template needs it | Adaptive Cards and Handlebars helpers in `services/templateService/TemplateService.ts` |

After adding or moving a feature, run `npm run build`. Check that the expected
`pnp-modern-search-*` chunk exists and that the entry bundle did not grow unexpectedly. Report the
bundle-size check in the pull request.
