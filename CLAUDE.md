# PPL Fitness: notes for coding agents

Read `AGENTS.md` first: this is Next.js 16, so check `node_modules/next/dist/docs/` before using any Next API.

## Commands
- `npm run check` before you finish (lint with 0 warnings, typecheck, Vitest). `npm run test:e2e` for UI changes.
- After editing `src/db/schema.ts`: `npm run db:generate`, review the SQL, then `npm run db:migrate`.

## Rules of this codebase
- **Business rules live in `src/domain/`**: pure TypeScript, no React/Next/DB imports. Behaviour changes there must keep `tests/unit/parity.test.ts` green, unless the change is intentional, in which case update the test and say so.
- **Writes** go through `src/server/actions/*` ('use server'): `requireAppContext()` → zod validation → a function in `src/server/commands.ts`. Never trust client-sent names or ids; derive them on the server (see `exercise()` in `actions/app.ts`).
- **Reads** go through `src/server/queries.ts` with the userId from `src/server/dal.ts`.
- **Cache Components is on.** Per-user data must be read inside `<Suspense>`. No `Date.now()` or `Math.random()` during render in client components (use effects or handlers).
- **Next keeps visited pages mounted (React Activity).** Use `useId()` for label/input ids, never fixed ids. Assume state survives navigation; key components by their server data when it must reset.
- Forms that must keep input after a validation error use `useFormAction` (dispatches from onSubmit, so React doesn't auto-reset the form).
- Optimistic UIs persist through `usePersist` (debounce + per-chain ordering + retry). Give related writes the same `chain`.
- Theme tokens are in `src/app/globals.css` (`@theme`). Use them (`bg-card`, `text-accent`, `display` class), not raw hex.
