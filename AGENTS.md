# Repository Guidelines

## Project Structure & Module Organization

- `src/` contains the application scaffold. Keep API/UI entry points under `src/api/` and shared data-processing logic under `src/lib/`.
- `data/problema-2/case_operacoes/` contains the operational CSV inputs, business parameters, and data dictionary. Treat these files as source data; do not silently change their schema.
- `spec/` contains the product requirements, business rules, agent contract, UI expectations, and acceptance criteria. Consult the relevant spec before implementing behavior.

## Build, Test, and Development Commands

There are currently no configured npm scripts: `package.json` is empty and dependencies have not been declared. Before adding implementation, define scripts such as:

- `npm run dev` — start the local development server.
- `npm run build` — create a production build.
- `npm test` — run the automated test suite.
- `npm run lint` — check formatting and static analysis.

Do not document a command as supported until its script and dependencies exist.

## Coding Style & Naming Conventions

Use TypeScript for application code, two-space indentation, semicolons, and single-quoted strings. Prefer small, typed functions with explicit return types at API and data boundaries. Use `camelCase` for variables/functions, `PascalCase` for React components and types, and `kebab-case` for new Markdown or data filenames. Keep business rules centralized in `src/lib/` rather than duplicating them in routes or UI components.

## Testing Guidelines

No testing framework or coverage threshold is configured yet. When introducing one, add unit tests for metric calculations, CSV parsing, and agent actions; place tests alongside modules or in `tests/`, and use names such as `metricas.test.ts`. Include edge cases from `spec/01-regras-e-metricas.md` and acceptance scenarios from `spec/03-ui-e-criterios-aceite.md`.

## Commit & Pull Request Guidelines

Git history is not available in this checkout, so no existing commit convention can be inferred. Use short imperative commit subjects (for example, `Add exception prioritization metrics`). Pull requests should explain the behavior change, reference the applicable `spec/` section, describe validation performed, and include screenshots for UI changes or representative input/output examples for data and agent changes.

## Security & Configuration

Keep secrets in `.env` files and out of source control; update an example configuration file when new variables are introduced. Validate and sanitize CSV or user-provided values before using them in calculations, prompts, or responses.
