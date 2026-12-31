# Contributing to ARK-E

Thanks for your interest in ARK-E. Issues and pull requests are welcome.

## Before you start

- Open an issue first for large changes, new features, or refactors.
- Keep pull requests focused on one change.
- Do not commit `node_modules`, `dist`, or local editor files.

## Development setup

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

## Code style

- TypeScript with strict mode. Avoid `any`.
- Follow the existing component layout in `src/components/`.
- Use Tailwind classes for styling. RTL layouts must use logical properties, not left/right only rules.
- Every user-facing string must be added to all nine files in `src/i18n/locales/`. The locale test checks that keys and placeholders match across languages.
- Do not add analytics, tracking, or server-side dependencies. ARK-E is local-first.
- Sanitize any HTML that comes from a network request or user input.

## Pull request checklist

- [ ] `npm run lint` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] Persian and Arabic text still lays out correctly (RTL).
- [ ] The mobile layout still works at 360px width.

## Commit messages

Use short imperative messages, for example:

```
Add custom theme import validation
Fix RTL spacing in reply composer
```

## License

By contributing, you agree that your work is licensed under the MIT License.
