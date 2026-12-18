# How to contribute?

You can contribute to this project at multiple levels:

- Help us with the [issues list](https://github.com/microsoft-search/pnp-modern-search/issues) by:
    - Answer questions from the community
    - Fix issues in the code
- [Improve documentation](./build-the-doc.md) by:
    - Correcting typos
    - Clarify configuration and examples
    - Add business scenario tutorials
- Add new reusable [components](./extensibility/custom_web_component.md), [suggestions providers](./extensibility/custom_suggestions_provider.md) or [Query modifier](./extensibility/custom_query_modifications.md)
 to the extensibility library.
- Add Web Part translations

As a result, we accept pull requests from the community. You can refer to [this post](https://pnp.github.io/script-samples/contributing/submitting-pull-requests.html) to learn how to make a PR on a GitHub repository.

!!! note
    Your PR must target the `develop` branch.

!!! important
    
    **Your PR will be automatically rejected if**

    - It alters too much of the solution core architecture or the amount of code is too substantial to be reviewed properly.
    - You don't provide any detailled steps to test it.
    - It contains a new feature that was not discussed previously with the maintainers.

# Setting up the solution locally

The repository contains two packages. The extensibility samples are in a separate repository.
Check each package's `package.json` for its supported Node.js version and pinned pnpm version.

| Project | Description
| --------| ----------
| `search-parts` | SPFx Web Parts code
| `search-extensibility` | Published package containing shared interfaces and base classes for extensions.
| Extensibility samples | Reusable extensions in [pnp-modern-search-extensibility-samples](https://github.com/microsoft-search/pnp-modern-search-extensibility-samples).

## Setup the **search-extensibility** project

!!! note
    By default, `search-parts` and the extensibility samples use the published
    [`@pnp/modern-search-extensibility`](https://www.npmjs.com/package/@pnp/modern-search-extensibility){:target="_blank"} package.
    
    Follow these steps only if you intend to perform some changes on the `search-extensibility` project.

!!! important
    Because this project is published as an npm reference, any change is critical.
    
    Please do not commit changes if you are not sure about what you are doing.

The `search-extensibility` package contains shared interfaces for the Web Parts and extensions.
To test local package changes in a consuming project:

1. Open `search-extensibility` and install dependencies with `pnpm install`.
2. Build the package with `npm run build`.
3. Run the command `npm link` to create a symbolic link.

Linking creates a global npm link and changes the consuming project's `node_modules`. The Web Parts
otherwise use the published package.

## Setup the **search-parts** project

1. From `search-parts`, run `pnpm install`.
2. Run `npx --no-install heft test` to build and run the unit tests.
3. Run `npm run build` to run the production tests and package the solution.

### Filter UI regression tests

From `search-parts`, run `npx playwright install chromium` once, then `npm run test:ui`.
This builds the current source and runs focused Chromium tests against the real filter list and
Fluent UI controls, using the vertical filter layout CSS. The tests measure the spacing between
radio indicators, icons, label text and counts in narrow/wide, light/dark and RTL layouts, before
and after selection. No SharePoint tenant is required; the unused extensibility web-component base
is stubbed and file-icon images are served by the test. This does not replace testing in SharePoint.
Failure traces are saved under `search-parts/test-results/`.

!!! note
    To use the local `search-extensibility` package, run
    `npm link @pnp/modern-search-extensibility` from `search-parts` after installing its dependencies.

## Debug the solution

- From `search-parts`, run `npm start` to start the Heft development server.
- Use the SharePoint-hosted workbench or an authorized SharePoint page to debug the Web Parts. Configure the
  debug URL for your own environment.
