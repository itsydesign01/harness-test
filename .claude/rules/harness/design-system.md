---
paths:
  - "**/*.{tsx,jsx,css}"
---

# Design system

These are shared harness rules. If a rule outside `.claude/rules/harness/` or the project's `CLAUDE.md` conflicts with one here, follow the project's rule.

## Which library

- Check `package.json` dependencies (and `node_modules`): `@itandsy/design-system` present → **new** (active). Only `@itandsy/react-common` → **old**. Both → new.
- Import from the active library only. Never mix the two libraries' `styles.css` / Tailwind preset.
- The active library's real exports decide what exists: the DS lookup checks them against `node_modules`.
- Never build a component the library already has. If the new library lacks one (known: `Outline`, `Opacity`) or its props are missing/buggy: if the old library is also installed, import only that component from it and tell the user; otherwise do not build it, report and ask.
- Old library differences: responsive tokens use the typo prefix `webRsponsive-*`, and `dark:` exists (`darkMode: ["class"]`).

## Tokens (new library)

- Color: semantic tokens only (`bg-primary-normal`, `bg-background-normal-normal`, `text-label-normal`, `text-status-negative`, `border-line-normal-normal`, `bg-fill-normal`, `text-static-white`). Never the palette (`--color-global-*`, `text-global-gray-90`), Tailwind default colors, or hex: dark mode switches via `:root[data-theme]` and only semantic tokens follow it.
- Page margins/gutters: `webResponsive-*` tokens with **no** breakpoint prefix (the variable switches per viewport): `pt-webResponsive-top`, `pb-webResponsive-bottom`, `mx-webResponsive-margin`, `px-webResponsive-content-horizon-margin`, `gap-x-webResponsive-gutter-horizontal`, `gap-y-webResponsive-gutter-vertical`. `md:pt-webResponsive-top` is wrong.
- Typography: `text-heading1-bold`, `text-body1-normal-bold`, `text-label1-normal-medium`. Radius: `rounded-dialog`, `rounded-largeButton`, `rounded-toast`. Shadow: `shadow-normal`, `shadow-emphasize`, `shadow-strong`.
- No arbitrary values for what tokens cover (type, color, radius, shadow, page spacing): `text-[15px]`, `rounded-[12px]`, `bg-[#f5f5f5]` are wrong. If the design shows a value no token matches, ask.
- Custom overlays (only where neither the project's dialog wrapper nor the DS `Dialog`/`BottomSheet` fits): max width `max-w-webResponsive-dialog-max-width`, dim `bg-material-dimmer`. `appResponsive-*` tokens are for the app webview only; never use them on the web.
- New app-only tokens go in `@theme` in `globals.css`, with their dark values under `:root[data-theme="dark"]`. There is no `tailwind.config`; do not create one.
- Keep the `globals.css` wiring as it is: the `@layer` declaration and import order. Do not import the DS `fonts.css` (fonts come from `next/font/local`) or the v3-only `./preset`.
- The DS `charts` and `editor` subentries need their peer dependencies (`recharts`, `@tiptap/*`) installed in the app.
- Breakpoints are custom, not Tailwind defaults: xs 0 / sm 600 / md 992 / lg 1200 / detail-desktop 1366. Mobile first. `xl:`/`2xl:` are not redefined and keep Tailwind's 1280/1536, which no design width uses: do not use them.
- `cn` comes from `@itandsy/design-system` (shares the DS twMerge config). Do not write a local clsx + twMerge `cn`.
- Variants for custom UI the DS lacks: `tv` (tailwind-variants), not CVA, created with `{ twMerge: false }` and merged with the DS `cn`: `cn(button({ size }), className)`. `tv`'s own merge does not know the DS tokens and drops them (`tv({ base: "text-body1-normal-bold text-label-normal" })()` returns only `text-label-normal`); `cn` afterwards cannot bring them back. Add `tailwind-variants` to the app's dependencies; it is not one by default.
- Theme mode: `const { mode, toggleMode, setMode } = useTheme()`, only inside `ThemeProvider`.

## Responsive layout

- Branch layout in CSS only. Viewport width → `sm:`/`md:`/`lg:`. Width of the parent → container queries: an area beside a sidebar, or cards inside a sidebar or grid cell, changes with the space it gets, not with the viewport. Put `@container` on the parent and `@sm:`/`@md:`/`@lg:` on the children (Tailwind v4 core, no plugin or config). Viewport prefixes there make the content overlap when the sidebar takes width. Check this before reporting such an overlap as a design system issue.
- Never use `useMediaQuery`, `matchMedia` or `window.innerWidth` to branch layout: it flashes on first render and breaks SSR. Exception: a decision CSS cannot express (such as where to place a portal) may use `useMediaQuery` from `@/shared/hooks`, not the one the DS also exports, and never a new one. It returns `false` on the first render.
- Never build class names at runtime (`` `${bp}:flex` ``, `` `grid-cols-${n}` ``): Tailwind scans the source statically and generates no CSS for them. Map each case to a full literal class.
- No responsive values in inline `style`.

## Custom UI (only what the DS lacks)

- Take `className?: string` and merge it last: `cn(base, condition && "...", className)`.
- Focus ring: `focus-visible:ring-2 focus-visible:ring-primary-normal`, not `focus:`.
- SVG icons take their color from `currentColor` and a token class (`text-label-normal`), not a fixed `fill`/`stroke`.
- Open state props are `open`/`onOpenChange`, not `isOpen`/`onClose`.
- Loading placeholders use the DS `Skeleton` shaped like the content (as the `<Suspense>` fallback or in `loading.tsx`), not a spinner or a hand-made pulse.
- Images use `next/image`. The main above-the-fold image gets `priority`. `fill` needs a `relative` parent and `sizes`.

## Accessibility (markup you write; DS components handle their own)

ESLint (jsx-a11y) already checks `alt`, click handlers on static elements and label association. Also:

- Icon-only buttons: `aria-label`.
- A field you build yourself, in error: `aria-invalid` and `aria-describedby` pointing at the message; the message has `role="alert"`. DS inputs follow the "Field errors" table below.
- Menu or disclosure triggers: `aria-expanded` (plus `aria-haspopup` for menus). A button while loading: `aria-busy`.
- Decorative icons and images, and the required-field `*`: `aria-hidden="true"` (or `alt=""`).
- Ids that link a label, field and message come from `useId()`, never `Math.random()` or a fixed string.

## Field errors

Some DS inputs render their own error message; adding `FieldErrorText` to them shows the message twice.

| Field | Error | Why |
| --- | --- | --- |
| `TextField` | `negative={errors.x?.message}` | ring, message, `aria-invalid` and `aria-describedby` wired by the DS |
| `TextBox` | `negative={...}` | ring, message and `aria-describedby` wired by the DS |
| `ComboBox` | `negative={...}` | delegates to its inner `TextField` |
| `SelectBox` | `FieldErrorText` | no error prop: render it and connect `ariaDescribedBy` |
| `CheckBox` / `Radio` / `Switch` etc. | `FieldErrorText` | no error prop |
| Custom fields (file upload etc.) | `FieldErrorText` | not provided by the DS |

- Never use both `negative` and `FieldErrorText` on one field.
- With `negative`, pass the input an `id`: the DS derives the message id (`{id}-helper`) from it, and the aria wiring is incomplete without it.
- With `FieldErrorText`, give it an `id` and point the input's `ariaDescribedBy` (or `aria-describedby`) at it.

## Component usage

- Before using a DS component directly, check `shared/ui` for the project's wrapper of it (such as `CommonDialog`, `EmptyState`, `FieldErrorText`) and use the wrapper: it carries project wiring (scroll lock, modal history, error ids) that the bare component lacks.
- The harness keeps no component APIs or Figma-to-code tables. Before using a component, look it up as `.claude/skills/build-screen/references/ds-usage.md` says (Storybook component manifest, or the installed package types when the manifest is unavailable). Figma component names work as input.
- Use a component only as its props and stories document. If the design needs something they do not cover, do not work around the component; report the gap to the user (see the same file). It is fixed in the design system docs, not with a harness rule.
