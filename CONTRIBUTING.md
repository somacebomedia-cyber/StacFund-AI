# Contributing to StacFund AI

Thank you for helping improve StacFund AI. Please follow these guidelines to keep the codebase clean, stable, and launch-ready.

## Package Manager

- Use **npm only**. Do not introduce `yarn.lock`, `pnpm-lock.yaml`, or `bun.lock`.
- The repository includes `.npmrc` with `legacy-peer-deps=true`; always install with `npm install` (or `npm ci` in CI).
- Never add `"latest"` as a dependency version in `package.json` — pin explicit versions or compatible semver ranges.

## Branching Conventions

Create feature or fix branches from `main`:

- `feature/<short-description>` — new functionality
- `fix/<short-description>` — bug fixes and regressions
- `chore/<short-description>` — hygiene, docs, or dependency updates

Keep commits small, focused, and clearly labeled.

## Pull Request Checklist

Before opening or merging a pull request, verify every item below:

- [ ] **CI is green** (`.github/workflows/ci.yml` passes)
- [ ] `npm run lint` passes with zero errors
- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm run build` succeeds cleanly
- [ ] No `"latest"` dependencies added to `package.json`
- [ ] No hardcoded secrets, API keys, or unreferenced assets under `public/` (especially `public/assets/aistudio/`)
- [ ] No new ad-hoc hex colors outside established brand/design tokens (`#050510` canvas, `#a855f7` brand purple, Tailwind slate/gray scales)
- [ ] Changes preserve dark glassmorphism styling and mobile responsiveness
- [ ] All Firestore reads/writes handle errors gracefully and surface feedback to users
