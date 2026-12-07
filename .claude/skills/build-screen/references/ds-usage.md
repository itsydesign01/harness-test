# Design system component lookup

The design system's own docs are the source of truth for component usage. The harness keeps no copy of component APIs or Figma-to-code tables, because a copy goes stale whenever the design system changes. `scripts/ds-usage.sh` in the `build-screen` skill folder prints only the components you ask for. Never fetch the manifest or the Storybook site yourself, and never read the script's cache: the manifest is over 1MB. Report to the user in Korean.

## Look up

Run from the project root so the script can find the installed package.

```bash
bash .claude/skills/build-screen/scripts/ds-usage.sh show "Input/Combo Box" Button
bash .claude/skills/build-screen/scripts/ds-usage.sh search table
```

- `show` takes code names or Figma component names. For each component it prints the import, description, every prop (`?` = optional, `= value` = default) and the story names with descriptions.
- `Several candidates`: run `show` again with the right code name. `No component ... matches`: the design system does not have it. Do not build it; tell the user.
- `NOT exported in this version`: Storybook documents the latest release, and the project's installed version does not have this component. Tell the user (update the package or skip it). Do not copy it from Storybook.
- Props in the manifest and the installed types can differ when versions differ. The installed types decide what compiles; the type-check hook reports a mismatch.

## When the manifest is unavailable

The script says `Manifest unavailable` and prints the props types of the installed package (`node_modules/@itandsy/design-system/dist/**/<Name>.types.d.ts`) instead. Use those. Description comments in the types file are the documented usage. `--types` forces this mode.

## Usage the docs do not cover

Use a component only the way its props and stories document. First check that the design places this component at all: when the design builds that part from smaller components (its own fields, buttons and text), use those instead. That is not a workaround, and there is no gap. If the design places the component and needs something the docs do not show (content the props do not take, a variant that does not exist, a behavior with no prop):

1. Do not work around it: no JSX stuffed into a string prop, no wrapping or restyling to bypass the component's own handling.
2. Tell the user what is missing, quoting the component, the prop and the design node. It is a gap in the design system docs or the component, to be fixed in the design system repo.
3. Do not add a rule for it to the harness or the project's CLAUDE.md.

## Options

- `--snippets`: also print story code. Story code wraps Storybook-only helpers (`ControlledComboBox`, `StoryGrid`, `StateRow`), so read it for intent; do not paste it into app code.
- `--refresh`: re-download the manifest (cached for 1 hour).
- `--url <manifest-url>` or `DS_MANIFEST_URL`: a manifest other than `https://dev-design-system.syai.kr/manifests/components.json`.
