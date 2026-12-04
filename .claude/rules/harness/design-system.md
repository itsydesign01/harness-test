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
- Breakpoints are custom, not Tailwind defaults: xs 0 / sm 600 / md 992 / lg 1200 / detail-desktop 1366. Mobile first.
- `cn` comes from `@itandsy/design-system` (shares the DS twMerge config). Do not write a local clsx + twMerge `cn`.
- Variants for custom UI the DS lacks: `tv` (tailwind-variants), not CVA.
- Theme mode: `const { mode, toggleMode, setMode } = useTheme()`, only inside `ThemeProvider`.

## Component usage

- The harness keeps no component APIs or Figma-to-code tables. Before using a component, look it up as `.claude/skills/build-screen/references/ds-usage.md` says (Storybook component manifest, or the installed package types when the manifest is unavailable). Figma component names work as input.
- Use a component only as its props and stories document. If the design needs something they do not cover, do not work around the component; report the gap to the user (see the same file). It is fixed in the design system docs, not with a harness rule.
