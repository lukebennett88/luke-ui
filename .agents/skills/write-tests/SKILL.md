---
name: write-tests
description: >-
  Write, change, or review tests in the Luke UI repository, including pull requests that change
  them: *.test.ts, *.browser.test.tsx, test fixtures, accessibility checks, and visual regression
  cases.
---

# Write tests

[TESTING.md](../../../docs/TESTING.md) owns the testing rules and wins where this skill disagrees.
Read all of it before you write or review a test, and follow its links for specialist workflows such
as visual regression.

## Workflow

1. List the tests that already cover the code, with the command in
   [Scope](../../../docs/TESTING.md#scope).
2. Name the contract, then answer the questions in
   [Before you add a test](../../../docs/TESTING.md#before-you-add-a-test). When any answer is no,
   add no test and say so. Prefer extending or replacing a listed test to adding one.
3. Choose the smallest test type in TESTING.md that proves it. Add a type test only when a public
   type contract could regress while ordinary compilation still passes.
4. Read the existing tests beside the code and the helpers they use. Match a comparable test:
   - Browser component test with axe and visual captures:
     `packages/@luke-ui/react/src/core/alert-dialog/alert-dialog.browser.test.tsx`.
   - Node unit test for pure logic: `packages/@luke-ui/react/src/core/styles/responsive.test.ts`.
5. Write the smallest meaningful test and watch it fail for the reason it exists: write a bug fix's
   test before the fix, and break the code briefly to check any other. Before you delete a test for
   behaviour that stays, break the code the same way and check that something else fails.
6. Remove nondeterminism, then verify from the repository root:
   - Run `TURBO_FORCE=true pnpm run test:code` and `pnpm run check`.
   - For a test that `test:code` leaves out, run the command TESTING.md gives for it.
   - Report a run that could not start as not run.
7. In the pull request, name the contract each new test protects. For each deleted test, name what
   still covers its contract, or say that the behaviour is gone.

## Reviewing

Review with [review-pr](../review-pr/SKILL.md), citing the TESTING.md section that owns each
convention. Report a new test that fails
[Before you add a test](../../../docs/TESTING.md#before-you-add-a-test) as a finding, and name what
already covers it. Show a flaky test with the failed run.
