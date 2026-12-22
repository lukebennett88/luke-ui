# Papercuts

This log records repository friction, technical debt, and guidance gaps observed during real work.
Read these instructions before you add or update an entry. Level-two headings are reserved for
entries, so the number of `##` headings is the number of entries.

**Format.** Start each entry with a `## <symptom>` heading, followed by three list items: `Seen`,
`Where`, and `Problem`. Name the symptom, not a proposed solution. Write "Generated files are
missing after a package-local script", not "Run generate before every script". In `Where`, name the
location of the observed failure, and cite the governing rule or skill as context.

**Evidence.** Record a papercut only with evidence: a concrete task, PR, file, command, failure,
before and after example, or observed cost. A quality problem that no guide covers counts when it
has evidence. "Could be cleaner" does not. Do not record sandbox, network, or environment failures,
guesses, speculative improvements, changed minds, clarifications, or unsupported taste.

**Recurrence.** Search the headings first. When the symptom already has an entry, add a `Seen`
occurrence instead of a new entry. Add one dated occurrence per independent task or PR, with its
evidence, such as `2026-10-11 (#801)`. Retries within one task count once. Several PRs on the same
date count separately. Silence does not mean an entry is resolved.

**Scope.** Fix small friction within authorised implementation rather than logging unresolved debt.
When the same change resolves the symptom, remove its entry or do not add one. A guidance failure
qualifies when evidence shows output contradicted an applicable rule that the workflow required
consulting. This includes agent-authored documentation and test violations on the first occurrence,
even after correction. Record the symptom, location, rule, and workflow requirement. Do not infer
that the agent skipped or misunderstood guidance. Correcting implementation alone does not resolve a
guidance failure.

### Handoff

Read-only review, including self-review, never writes this log. Supply an evidenced candidate in
`Seen`/`Where`/`Problem` format, or a `Seen` occurrence for a matching entry. Reference the finding
and mark it **not recorded**. A draft remains pending until authorised implementation evaluates it.

Authorised implementation addressing the findings checks the current log and records each qualifying
candidate or occurrence. Explain why each omitted candidate does not qualify. Reuse an existing
entry for a recurring symptom. Keep both additions when resolving a log conflict.

Permission to record grants no authority to edit code, stage, commit, push, or publish. When
committing is authorised, commit log-only entries separately, for example
`Record papercut: <symptom>`, and mention them in the PR. Follow
[work-on-issue verification](skills/work-on-issue/SKILL.md#verify) before committing. A session that
cannot record or commit reports pending candidates and their status in its final message.

**Triage.** Mention it in your final message when this file reaches 10 entries, or when one entry
reaches 3 occurrences. At 10 entries, triage the whole log. At 3 occurrences, triage that entry.
Each triaged entry is fixed, transferred to a GitHub issue that tracks that specific failure, or
rejected. A guidance failure is fixed only when the guidance changes. Search for an existing issue
before you open a new one. When you reject an entry because the intended behaviour is unclear,
document the intended behaviour. Remove resolved, transferred, and rejected entries. Git history
archives them. Never delete an entry only because it is old.

**Skills.** A skill for an established, repeatable workflow, such as writing a pull request, needs
no entry here. Propose any other new skill during triage, with evidence of a failure that a workflow
would have prevented and that a check or a pointer would not handle better. Two observed corrections
are a reason to consider a skill, not a requirement for one. The maintainer approves skill additions
and changes. Remove a skill when it is obsolete or when pilot or spot-check evidence shows it does
not help. Silence in this log is not evidence.

## Production settings API adds a control used only by tests

- Seen: 2026-10-21 (PR #903, #880). Review of `748dc121` found `holdMutations` and three mutation
  waits with callers only in browser tests.
- Where: `apps/reference-app/src/api/settings-api.ts` and `app.browser.test.tsx`. `docs/TESTING.md`,
  Component tests, forbids production APIs that exist only to make tests easier. The write-tests
  workflow requires reading that guide before authoring tests.
- Problem: The agent-authored timing cleanup added a production control solely for tests despite the
  required guidance. review-pr's easy-to-miss list and work-on-issue's pre-commit step already name
  the rule, so pointing to it again is not a remedy. Correcting the implementation does not
  establish that test authoring applies that rule.

## Browser tests use DOM selectors for named controls

- Seen: 2026-10-27 (#929). The newly authored `field-surfaces.browser.test.tsx` used
  `querySelectorAll('input'/'button')` to locate controls. Seen again: 2026-10-27 (#933). The newly
  authored `invalid-boundaries.browser.test.tsx` located the named Country Combobox with
  `querySelector` before review corrected it to `getByRole('combobox', { name: 'Country' })`.
- Where: `packages/@luke-ui/react/src/core/styles/field-surfaces.browser.test.tsx` and
  `packages/@luke-ui/react/src/core/styles/invalid-boundaries.browser.test.tsx`. `docs/TESTING.md`,
  Component tests, prefers roles and accessible names; the write-tests workflow requires reading
  that guide and its checklist requires role/name queries.
- Problem: Agent-authored browser tests used DOM selectors despite the required testing guidance.
  review-pr also calls out this rule, so another pointer does not address the workflow failure.
  Correcting the selectors does not establish that test authoring applies the rule.

## Pure validation cases added to a browser test

- Seen: 2026-10-28 (#962). Review moved invalid code-font input cases from
  `font-family.browser.test.ts` to `validate-input.test.ts`. Seen again: 2026-11-10 (PR #1049,
  #1051). Self-review removed an `iconSizeVars` return-value check from `icon.browser.test.tsx`.
- Where: `packages/@luke-ui/react/src/theme/` and `packages/@luke-ui/react/src/core/icon/`.
  `docs/TESTING.md`, Test types, places pure logic in Node unit tests; the write-tests workflow
  requires reading that guide.
- Problem: Agent-authored pure validation cases initially used the browser suite despite the
  required test-type guidance. Correcting the tests does not establish that the workflow applies it.

## Agent-authored docs state one rule in two places

- Seen: 2026-11-14 (PR #1087, #799). Independent review of `fa6577d` found the Dialog guide's Forms
  section and the Dialog primitives page's Size section stating the same control-size rule, and the
  Dialog guide's Accessibility section repeating the focus-return sentences from its Open state
  section.
- Where: `apps/docs/content/docs/components/overlays/dialog.mdx` and
  `apps/docs/content/docs/components/primitives/dialog.mdx`. `docs/DOCUMENTATION.md`, Writing style,
  says to explain a rule on the page that owns it and link to it from the others. The write-docs
  workflow requires consulting that guide.
- Problem: Agent-authored documentation repeated rules despite the required guidance. Correcting the
  pages does not establish that the workflow applies the rule.

## Agent-authored docs describe behaviour the code does not have

- Seen: 2026-12-02 (PR #1087, #799). Review of `3e069e63` found three errors. The
  `isCloseButtonDisabled` JSDoc stated `@default false` beside a comment explaining why the prop has
  no default. The Alert dialog guide told developers to set `isPending` "instead" of the required
  `confirmAction`. The Dialog primitives page said a description with its own `id` is not linked,
  but a browser probe showed it is linked once focus has moved into the dialog. Seen again:
  2026-12-10 (#1146). Newly authored guidance in `docs/DOCUMENTATION.md` said an `ExampleBlock`
  `title` is not drawn, but the block renders it in its header. 2026-12-21 (PR #1149). Review of
  `0821746e` found the Kbd guide and JSDoc still naming the body font after Kbd moved to the code
  font, and Blockquote inheriting `Text`'s `@default 'body'` for `typography` after its default
  became `lead`. 2026-12-22 (PR #1148). Review of `9dbdc155` found a `ComboboxControl` comment still
  saying its chrome duplicates `TextInputControl`'s after both moved to `fieldChrome`, and a JSDoc
  block in `test-utils/visual.tsx` left above the wrong function after `isScrollDriven` moved.
  2026-12-22 (#1180). #1130 removed the material contrast suite and the packed-consumer finish
  check. It left the theme authoring guide linking to a removed TESTING.md heading, and comments in
  `button.browser.test.tsx` and the Paper and Tactile fixtures naming the removed checks. 2026-12-22
  (PR #1195). The `parseBaseline` comment said `review` verifies the current baseline, although that
  verification had been removed. 2026-12-22 (PR #1196). `docs/STYLING.md` said overlapping utilities
  have equal specificity, although logical border widths use higher specificity. 2026-12-22 (#1189).
  A committed draft of `docs/DOCUMENTATION.md` said `check:docs` enforces the alphabetical component
  order, which nothing checks.
- Where: `packages/@luke-ui/react/src/core/dialog/primitive/header.tsx`,
  `packages/@luke-ui/react/src/core/kbd/kbd.tsx`,
  `packages/@luke-ui/react/src/core/blockquote/blockquote.tsx`,
  `apps/docs/content/docs/components/typography/kbd.mdx`,
  `apps/docs/content/docs/components/overlays/alert-dialog.mdx`,
  `apps/docs/content/docs/components/primitives/dialog.mdx`, and `docs/DOCUMENTATION.md`, Writing
  style. `docs/DOCUMENTATION.md`, Review, asks whether the docs match the code, and Comments and
  JSDoc limits `@default` to destructured defaults. The write-docs workflow requires checking the
  page against Review.
- Problem: Agent-authored documentation and JSDoc stated defaults and behaviour that the code
  contradicts despite the required guidance. Correcting the pages does not establish that the
  workflow checks docs against the code.

## Built stylesheet changes between builds of the same source

- Seen: 2026-12-22 (#1183). Builds of `bbdbac99` in two worktrees gave two `dist/stylesheet.css`
  files with the same rules in a different module order. The task branch gave both files in one
  worktree. Rule order within each layer matched, so rendering did not change. Compressed size
  differed by 102 bytes.
- Where: `packages/@luke-ui/react` `vp pack`. `@vanilla-extract/rollup-plugin` sorts CSS modules by
  the import chain of each module's last importer, and the importer order can vary between builds.
- Problem: A byte or size comparison of two builds can report a change that the source did not make,
  which cost this task an investigation.

## Composed layout changes omit axe coverage

- Seen: 2026-12-22 (PR #1196). The responsive layout migration added Grid and GridItem browser
  coverage without an axe check for a composed layout.
- Where: `packages/@luke-ui/react/src/core/grid/grid.browser.test.tsx`. `docs/TESTING.md`,
  Accessibility, requires axe in component tests, and write-tests requires reading that guide.
- Problem: Agent-authored component coverage omitted axe despite the required testing guidance.
  Adding the check does not establish that the workflow applies the rule.

## Cleanup script deletes dependencies when given an unknown flag

- Seen: 2026-12-22 (#1191, part 1). Running `node .github/scripts/clean.ts --help` deleted
  `node_modules` and the build caches in the repository root and every workspace. The pre-commit
  hook could only run after reinstalling dependencies.
- Where: `.github/scripts/clean.ts`, which the root `clean` script runs. No guide says which
  arguments are safe, and the script prints no usage.
- Problem: The script ignores unknown flags. Unless `--build` is present, it runs a full clean.
