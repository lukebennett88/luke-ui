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

## The documented host visual capture command cannot write its screenshots

- Seen: 2026-12-29 (inline `Numeral` fix). Every visual test failed with "Couldn't write file to
  fs". The same capture passed once `VISUAL_CAPTURE_DIR` was an absolute path.
- Where: `docs/VISUAL_TESTING.md`, "Run locally", and `packages/@luke-ui/react/vitest.config.ts`.
- Problem: The guide sets `VISUAL_CAPTURE_DIR` to a relative path, which fails for the host capture.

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

## Composed layout changes omit axe coverage

- Seen: 2026-12-22 (PR #1196). The responsive layout migration added Grid and GridItem browser
  coverage without an axe check for a composed layout.
- Where: `packages/@luke-ui/react/src/core/grid/grid.browser.test.tsx`. `docs/TESTING.md`,
  Accessibility, requires axe in component tests, and write-tests requires reading that guide.
- Problem: Agent-authored component coverage omitted axe despite the required testing guidance.
  Adding the check does not establish that the workflow applies the rule.

## Agent-authored guide puts a choice after the steps that depend on it

- Seen: 2026-12-26 (PR #1215). Review of `3162a081` found the custom components guide telling the
  reader to use the first approach that fits, then to check its last section, recipes, before
  following the two approaches above it. The Styling page listed recipes before tokens.
- Where: `apps/docs/content/docs/docs/custom-components.mdx`. `docs/DOCUMENTATION.md`, Instructions,
  says to put a prerequisite before the step that needs it. The write-docs workflow requires
  consulting that guide.
- Problem: The agent-authored guide sent the reader forwards and back despite the required guidance.
  Reordering the page does not establish that the workflow applies the rule.

## Inline Numeral breaks its sentence onto separate lines

- Seen: 2026-12-29 (PR #1235). "Spend A$90.50 more for free delivery." rendered on three lines in
  the Playground's shopping cart template, with `Numeral` inside a `Text` paragraph.
- Where: `packages/@luke-ui/react/src/core/numeral/numeral.tsx`.
- Problem: `Numeral` renders a `span` but passes `shouldDisableTrim={false}` to `Text` outside a
  heading, so `Text` cannot infer that inline elements skip trimming. The trim boxes are blocks and
  break the line. The template passes `shouldDisableTrim` to avoid it.

## Refactor leaves comments describing the replaced implementation

- Seen: 2026-12-29 (PR #1244). Review of `423ef925` found a comment saying that Box backgrounds have
  a class for each token, after the change gave them one class per foreground context, and the
  `surfaceStyle()` JSDoc forbidding a background without it, after the change added
  `surfaceFillStyle()` for that purpose.
- Where: `packages/@luke-ui/react/src/core/box/box.browser.test.tsx` and
  `packages/@luke-ui/react/src/core/styles/surface.ts`. `docs/DOCUMENTATION.md`, Keeping docs
  current, says to search comments and JSDoc for what a behaviour change made false. The write-docs
  workflow, which the change's `docs/STYLING.md` edits required, consults that guide.
- Problem: The agent-authored refactor updated `docs/STYLING.md` but left two comments that
  contradicted the code despite the required guidance. Correcting the comments does not establish
  that the workflow applies the rule.

## Text inside a React Aria item cuts the item's accessible name

- Seen: 2027-01-02 (PR #1257, #840). Review of `5c6a7b61` found docs search results named only by
  their section heading, such as "Open state", after native spans became `Text`. One search also
  repeated up to 11 IDs.
- Where: `apps/docs/src/components/search-dialog.tsx`. `docs/PUBLIC_API.md`, `slot`, says that
  `slot={null}` opts out of surrounding slotted text context.
- Problem: `Text` takes the label slot of a React Aria `MenuItem` without any warning. Pixel, focus
  and keyboard comparisons all matched, so only an accessible name or duplicate ID check shows it.
