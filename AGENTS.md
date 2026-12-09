# Agent instructions

These instructions apply to AI agents working on PnP Modern Search. Read the
[project guide](.agents/project-guide.md) for the repository layout, setup, and validation commands.
The [Copilot review instructions](.github/copilot-instructions.md) contain SPFx-specific rules
that also apply when implementing changes.

## Making changes

- Inspect the relevant implementation, tests, and documentation before changing behavior. Keep the
  change focused and preserve unrelated work.
- Add or update focused automated tests for changed behavior when practical. For a fix, cover the
  regression; for replacement code, also check relevant existing behavior, side effects, boundaries,
  and failure paths. Do not require tests for unrelated components.
- Run the checks appropriate to the change. If a suitable test or environment is unavailable,
  explain why and identify what remains unverified. Do not report skipped or unrun tests as passed.
- Update user documentation when a feature, configuration, or public extension contract changes.
- Protect credentials, search content, tenant and customer data. Use synthetic test data and remove
  sensitive values from logs, screenshots, test artifacts, and pull requests.

## Compatibility

Existing pages and extensions depend on persisted web-part properties, dynamic-data connections,
templates, provider behavior, supported hosts, and the published extensibility API. Trace the
affected producers and consumers before changing these contracts.

Preserve working behavior unless a breaking change is intentional and agreed. Describe the affected
usage and migration, update documentation, and test compatibility where practical. Do not hide
errors or assume a successful build proves SharePoint or Microsoft Graph behavior.

## Pull requests and human review

- Follow the [contribution guide](docs/how-to-contribute.md) and pull request template. Target
  `develop` unless the user specifies another base. Discuss new features with maintainers as the
  contribution guide requires.
- Create a pull request only when requested or as part of an authorized PR workflow. An agent may
  open a draft or a ready-for-review pull request, or mark a draft ready, as appropriate to the
  request and the available evidence.
- For a pull request with material agent-authored changes, start the description with
  `**🤖 Agent contribution — <agent name>**`. State what the agent contributed. Keep the template
  sections and include the checks actually run, their exact commands and results, reproducible test
  steps, unverified areas, and remaining risks. Distinguish agent-run checks from results reported
  by others, and update the evidence when later changes invalidate it.
- A human must review and understand the final changes and validation evidence. Agent review
  supplements human review; opening a pull request does not mean approval. Do not merge without an
  explicit user request.
