# Consumer evals

Measures how well a coding agent builds with the packed Luke UI packages, and whether registering
the bundled consumer skill improves the result. This is a prototype for
[#1227](https://github.com/lukebennett88/luke-ui/issues/1227). It covers agents that consume Luke
UI, not agents that contribute to this repository.

Run it by hand. No check, test, or CI task starts it. Model runs cost money.

## Run it

Start Docker, then run these from the repository root. Each builds and packs the packages first.

```sh
pnpm evals validate
pnpm evals smoke --model <full-model-id>
pnpm evals experiment --model <full-model-id>
```

| Command      | What it runs                                                   | Runs |
| ------------ | -------------------------------------------------------------- | ---- |
| `validate`   | Every solution whose outcome is known. No model.               | 8    |
| `smoke`      | The settings form once in each condition, to test the pipeline | 2    |
| `experiment` | Every task three times in each condition                       | 18   |

`smoke` and `experiment` need `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY`. Claude Code uses the
OAuth token when both are set. The agent can read the credential inside its sandbox, so use one you
can revoke.

Pass `--task <name>` to choose a task, and repeat it for more. Pass `--concurrency <number>` to
change how many runs share the machine. The default is 3.

Run `validate` after you change a task, its grading, or the packages. It fails unless `known-good`
passes every check and each other solution fails exactly the checks its task names in
`src/tasks.ts`.

## Conditions

Both conditions install the same tarballs, so both contain the skill at
`node_modules/@luke-ui/react/skills`.

- **Control:** nothing else.
- **Treatment:** the same skill is also at `.claude/skills/luke-ui`, where Claude Code finds it.

The difference measures registering the skill, not the skill's presence in the package or a way to
install it. The report shows when an agent read the packaged skill in the control. Those runs stay
in the results.

Agents have web access in both conditions, because the runner cannot block it for Claude Code. The
report counts the URLs and searches each agent used, and `records.json` lists them.

## Tasks

Each directory in `tasks` holds the agent's `PROMPT.md`, application code in `files`, the hidden
`grade.ts`, and its solutions. `src/tasks.ts` records the skill rule each task targets, the mistake
it expects, and the checks that detect it. Decide those before you run an agent.

- `known-good` passes every check.
- `known-bad` makes the mistake the task targets.
- `known-bypass` looks right, but skips the design system or breaks a rule in the prompt. Add one
  when a check could pass without the outcome it names.

`delete-dialog` targets no skill rule. It measures how usable the API is without guidance, so expect
no difference between the conditions.

Grade what someone using the page can observe, and accept every valid implementation. A prompt
states the outcome without naming a component or prop.

Agents must not change the files in a task's `files` or the dependencies. The verifier grades the
original of each, and the run fails "leaves the provided code and dependencies unchanged".

## Results

Each command writes a directory to `evals/results`, which Git ignores. It holds:

- `report.md`: the number of runs that passed each check, and each run's guidance use, time, and
  cost.
- `run.json`: the revision, tarball hashes, model, effort, and Claude Code version.
- `records.json`: the individual results behind the report.
- `packages`: the tarballs the runs installed.
- A directory for each run, with the agent's changes, transcript, grading output, and screenshots.
  Review the screenshots by hand.

The command saves `records.json` and `report.md` after every run, so stopping it keeps the finished
runs.

A run that ends before grading finishes has no check results. The report lists it under
"Infrastructure errors", the other runs continue, and the command exits with an error. A timeout
also appears there, so read its transcript before you blame the infrastructure.

## Isolation

The runner is [`@vercel/agent-eval`](https://github.com/vercel-labs/agent-eval). It grades each run
in a second container that receives only the agent's file changes. Read the installed version's code
before relying on its README, which describes unreleased features. In version 3.0.0:

- Only `EVAL.ts` and `PROMPT.md` are hidden from the agent, so `src/assemble.ts` bundles all grading
  into one `EVAL.ts`.
- No hook runs after grading, so checks and screenshots leave the verifier in the test output.
- The CLI's result cache ignores changes to the packages, so `src/run.ts` calls the runner's API,
  which never reuses a result.

The verifier ignores the agent's changes to files at the fixture's root, such as `package.json` and
`vite.config.ts`. The fixture therefore installs every dependency a task needs.
