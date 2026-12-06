# musubix8

**musubix8 combines SDD, TDD, and BDD to connect requirements, implementation, and observable behavior.**

English | [日本語](README-ja.md)

## From musubix7 to musubix8

[musubix7](https://github.com/nahisaho/musubix7) uses SDD to define what to build
and TDD to implement it through Red → Green → Refactor. musubix8 keeps both and
adds BDD: **agree on what users should observe before writing code, then use the
same examples for acceptance testing.**

For example, **Given** one item in stock, **When** a customer submits an order,
**Then** the order is confirmed and the remaining stock is zero.

### When BDD is most useful

SDD and TDD can already use examples and acceptance tests. BDD is most useful
when people can read the same requirement and still expect different outcomes.
In inventory allocation, look for cases like these:

- **A rule has more than one plausible interpretation.** Allocating by receipt
  date or by expiry date can both fill the order, but use different lots.
- **A boundary or prior state changes the result.** Decide whether a lot
  expiring today is eligible and what happens if a reservation is canceled twice.
- **A success response can hide a wrong state change.** Check which lots were
  used, how much stock remains, and whether ineligible lots were left unchanged.

Before coding, have the people who define, build, and test the behavior agree
on the expected outcome of one example that distinguishes the interpretations.
Then run it as an acceptance test through the actual UI, CLI, or API where
practical. If existing acceptance criteria and tests already communicate and
check the behavior, there is no need to write a duplicate scenario.

### What the trials showed

In 30 of 50 cases chosen to distinguish two interpretations of a business
rule, both implementations reported success but saved different results.

With the same implementation and tests, musubix7 and musubix8 produced the
same results. The difference was what the verification helpers checked:
with optional traceability and named-test evidence enabled, musubix8 caught
a missing scenario-to-test link and refused to count a run with no matching
cases as verified. The replay did not measure whether BDD reduces defects
during development.

#### Independent development comparison

In a separate trial, four GitHub Copilot CLI sessions (two per version) each
built the same two Node.js modules from scratch: inventory lot allocation and
grant selection. All sessions received the same written requirements but did
not share code or tests. Each submission ran against the same 20 acceptance
cases, written before development and withheld from the implementers.
**musubix7 0.1.8 passed 40/40 checks, and musubix8 0.1.1 passed 40/40**
(20/20 in every session, with no skips).

Both musubix7 sessions already recorded examples and counterexamples and
linked requirements to tests. Both musubix8 sessions also gave Given/When/Then
scenarios their own IDs, making each scenario easier to find in the
specification and follow to a named test and its run output. A link alone
did not establish that the test asserted every expected outcome. This small
trial found no difference in acceptance results. It compared released
workflows, not BDD in isolation, and does not establish a general effect on
defect rates.

## Development with SDD, TDD, and BDD

| Practice | Purpose | How musubix8 uses it |
|---|---|---|
| **SDD — Specification-Driven Development** | Decide what to build before implementing it. | Keep EARS-form requirements, acceptance criteria, examples, and stable REQ IDs in a single specification per feature. |
| **TDD — Test-Driven Development** | Implement a requirement through a short feedback loop. | Observe an assertion fail for the intended reason (**Red**), make the same test pass (**Green**), then refactor while preserving behavior. |
| **BDD — Behavior-Driven Development** | Clarify expected behavior through concrete examples before implementation. | Describe **Given** a context, **When** an action occurs, **Then** an observable outcome follows; connect scenarios to requirements and tests, and exercise the public UI, CLI, or API where practical. |

The workflow is **specification → concrete behavior examples → TDD implementation → scenario execution and evidence**.

Use your project's existing test runner. Scenarios and traceability checks are optional;
neither Gherkin nor a dedicated BDD runner is required. A matching scenario ID is not proof that its test ran or passed.
An optional verification manifest can report each linked scenario as pass, fail, stale, or unverified.
See the [behavior guide](.github/skills/sdd-tdd/references/behavior.md) for scenario execution and evidence.

GitHub Copilot CLI and Claude Code are supported hosts. The package also includes
evidence-backed requirements extraction and technical writing with Japanese review.

[Application development guide (Japanese)](docs/application-development-guide-ja.md) ·
[Changelog (Git source)](https://github.com/nahisaho/musubix8/blob/main/CHANGELOG.md)

**Application trial:** With the npm release `musubix8@0.1.1`, we built 50 business
CLI prototypes from scratch, including lot allocation, cash reconciliation,
procurement voting, and records retention. Each had new domain logic, specifications,
and tests; all shared a small Node.js/SQLite runtime.

Each prototype exercised one concrete case where two plausible interpretations
of a business rule disagreed. All 50 targeted assertions failed under the alternate
interpretations and passed unchanged under the selected interpretations. In 30
cases both implementations reported success but saved different results. The
final run passed **150 business scenarios and 50 replay/revision checks** with
no failures or skips. All 50 projects passed traceability and evidence checks.

The cases were chosen for contrast; this was not an independent trial measuring
how often SDD/TDD misses bugs. It used synthetic data and did not verify UI or
production operation. The prototypes and raw logs are not public. See the
[method and examples (Japanese)](docs/application-development-guide-ja.md#50本の実験結果).

**Replay with musubix7 0.1.8:** With identical application code, fixtures, and
tests, the 50 targeted Reds and 200 final passes matched. All 50 projects passed
musubix7's `REQ → TEST` and check-level evidence validation. In separate probes,
musubix7 accepted a contract missing a scenario-to-test link and a success record
for a run that exited 0 without matching any test case. With optional scenario
traceability and named-test evidence enabled, musubix8 rejected the missing
`REQ → SCN → TEST` link and marked the unexecuted scenario as `unverified`.
This replay reused the same scenario tests; it did not compare independent
development workflows with and without BDD.

## Choose a Skill

| Skill | When to use it |
|---|---|
| [`sdd-tdd`](.github/skills/sdd-tdd/SKILL.md) | Development from scratch, or change-unit SDD/BDD/TDD for a completed project with specifications, tests, and Done records. Use concrete Given/When/Then scenarios where useful, with the project's native test runner. Explicit targets are TypeScript/Node.js, Python, and Rust. |
| [`existing-code-requirements`](.github/skills/existing-code-requirements/SKILL.md) | Bounded reading of existing code to produce an evidence-backed requirements draft. Read-only investigation and documentation are the default: do not modify target source/test/config. |
| [`technical-writing`](.github/skills/technical-writing/SKILL.md) | Write README, architecture/design or API guides from bounded sources; review Japanese with local GiNZA evidence and reasoned suggestions while preserving technical meaning. |

ECR is not an automatic preprocessing step for new development. A draft alone
does not satisfy the completed-project gate for `sdd-tdd`. Parts of the process
are language-independent, but this does not promise support or verification for
other languages. Skills and helpers are not a security boundary guaranteeing
agent judgment or execution. Label ordinary AI decisions as "AI approval", not
human approval; unresolved intent or required high-risk consent remains a blocker.

## Install

### Prerequisites

| Purpose | Requirements |
|---|---|
| Host | [Install and authenticate GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli/cli-getting-started), or [install Claude Code](https://code.claude.com/docs/en/setup) and [authenticate](https://code.claude.com/docs/en/authentication). Arrange access and authentication separately with your host. |
| Installation CLI below | Node.js **22+**; npm for the npm route, Git for the Git route. Reading Skill instructions alone needs no Node/npm; the installation and SDD/TDD helpers use Node.js 22+. Japanese review has separate optional Python dependencies below. |
| Your project | Its native language toolchain and test runner. Reproducing the bundled TypeScript example separately requires Node.js **24+** and `npm ci`. |
| Write access | `.github/skills/`, `.claude/skills/`, and `.sdd/` in the target project root. No shared CLI configuration or authentication changes are needed. |

### Install with npm (recommended)

[musubix8 is available on npm](https://www.npmjs.com/package/musubix8).
Run from the target project root:

```sh
npm install musubix8@latest && npx --no musubix8 init
```

`@latest` selects the version tagged `latest` on npm (`npm view musubix8 dist-tags`),
not the current Git `main`. Both the package and the executable are named `musubix8`,
separate from the predecessor's `musubix7` package and `musubix` executable.
`&&` stops on install failure; `npx --no` declines any additional package installation.

### Install from Git source

Run **from your target project root**, using an unused neighboring directory for
the checkout. The `main` source contains the existing `bin/musubix.mjs`
entrypoint; it does not execute a registry package.

```sh
git clone --branch main --single-branch https://github.com/nahisaho/musubix8.git ../musubix8-skills &&
git -C ../musubix8-skills rev-parse HEAD &&
node ../musubix8-skills/bin/musubix.mjs init
```

If you change the checkout location, update all three paths. Keep the printed
source commit for reference, and run the final command from the target root too.
The Git checkout also includes the changelog and examples, which the npm package
does not ship.

### Destinations and safe reruns

`musubix8 init` copies all three Skills into the **calling working directory**. There
is no host-selection option.

| Skill | Copilot CLI | Claude Code |
|---|---|---|
| `sdd-tdd` | `.github/skills/sdd-tdd/` | `.claude/skills/sdd-tdd/` |
| `existing-code-requirements` | `.github/skills/existing-code-requirements/` | `.claude/skills/existing-code-requirements/` |
| `technical-writing` | `.github/skills/technical-writing/` | `.claude/skills/technical-writing/` |

Installation baselines are `.sdd/skill-install.json`,
`.sdd/skill-install-existing-code-requirements.json`, and
`.sdd/skill-install-technical-writing.json`. Rerunning with identical
source, identity, destinations, and baselines writes nothing. Existing manual
copies stop as an unknown baseline even if identical; local edits, extra/missing
files, mode changes, and unsafe links are also rejected with a nonzero result.
Preserve the original files and metadata and review the differences. There is
no force option or automatic overwrite. Do not run alongside another writer.
All destinations are preflighted, but the operation is not fully atomic:
mid-write I/O failures report `incomplete: true` without automatically rolling
back files already written.

`init` does not run git operations, install dependencies, execute Skills, or
change shared settings or authentication. For manual single-host installation,
copy each **entire** verified Skill directory to the appropriate location above;
stop and review differences if any file, directory, or link (including a broken
link) already exists. See the [installation helper guide](.github/skills/sdd-tdd/references/helpers.md#安全な導入更新)
for the relative Claude link mode and update preview, review, and apply steps.
That positional installer CLI is **sdd-tdd-only**: do not pass it an ECR or writing Skill source.
Copies do not synchronize automatically; review source versions and edits in
both destinations before updating.

Start `copilot` or `claude` in the target root. In Copilot,
`copilot skill list` can check discovery. In conversation, use `/sdd-tdd`,
`/existing-code-requirements`, `/technical-writing`, or natural language explicitly naming the Skill,
and confirm that its `SKILL.md` was read. Placement or discovery alone is not a
successful execution of the process.

## Start from scratch

Explicitly request `sdd-tdd` and start with one small feature.

1. Clarify the goal, success conditions, and exclusions; resolve only unknowns that affect decisions.
2. Write the single specification in `.sdd/specs/<feature>.md`, with EARS-form requirements, acceptance criteria, examples/counterexamples, stable REQ IDs, and test mappings. Where concrete user-visible examples help, add stable Given/When/Then scenarios linked to REQ IDs and tests.
3. Use the host's planning facilities for dependencies and completion criteria, then run a meaningful failing assertion: **Red**, using the project's native runner.
4. Make **the same test Green** with minimal implementation; refactor and run affected regressions as needed.
5. Reconcile specification, implementation, and tests; collect required checks, evidence, and review before recording Done. Failures, skips, and unperformed checks are not success.

Example request (copy and adapt):

```text
Use sdd-tdd to build a TypeScript discount calculator from scratch in this root.
Amounts are nonnegative integers; discount percentages are integers from 0 to 100.
Round the discounted amount down. Reject out-of-range inputs; exclude UI, databases,
and publishing. Clarify only missing intent, then define the specification and acceptance criteria first.
Use the host's plan, run an actual assertion Red and the same test Green, then the
necessary regressions, evidence, and Done. Distinguish executed, reused, and unperformed checks.
```

Environment, import, or compiler failures and skipped tests are not TDD Red.
The [optional EARS helper](.github/skills/sdd-tdd/references/helpers.md#ears-形の任意検査)
checks sentence form only; it does not replace requirements review.
See the [workflow](.github/skills/sdd-tdd/references/workflow.md) and
[verification guide](.github/skills/sdd-tdd/references/verification.md). For public-interface scenario execution,
evidence, cleanup, and feature-map maintenance, see the [behavior guide](.github/skills/sdd-tdd/references/behavior.md).

## Start from existing code, then add a feature

First request `existing-code-requirements` with a **reading scope and output**.
Separate observed facts, inferred intent, unknowns, and requested future state,
with evidence such as paths, symbols, and tests. Preserve existing canonical
documents, IDs, and user edits. Unexecuted tests are not proof of success or
correct business requirements.

```text
Use existing-code-requirements to draft requirements for this root's discount feature.
Start at src/discount.ts. Read only src/discount.ts, tests/discount.test.ts,
the existing .sdd/specs/discount.md, and directly referenced configuration, up to 800 lines total.
Write limited changes to .sdd/specs/discount.md, preserving existing documents, IDs, and edits.
Separate observed facts, inferred intent, unknowns, and requested future state, with evidence.
Identify contradictions and unexecuted tests. Do not change source/test/config.
If more reading is needed, stop and report before expanding the scope.
```

Replace those example paths with your project's paths. After drafting, resolve
intent and contradictions, supply missing requirements and actual tests, **run**
the necessary checks, and identify verification gaps. **Actually establish a
completed baseline with specifications, tests, and Done under musubix7 or musubix8 before**
moving to change-unit SDD/TDD. Fill baseline gaps first or explicitly leave the
work incomplete; a draft alone does not pass the completed-project gate.
Then, for example:

```text
Verify the completed baseline against its specification, actual tests, and Done,
then use sdd-tdd for change DISCOUNT-002: change the maximum discount percentage to 50.
Preserve the old Done and REQ IDs. Update affected canonical specifications,
acceptance criteria, and the host plan first, then run assertion Red for the new
expectation, the same test Green, necessary regressions and evidence, and this change's Done.
If the completed baseline cannot be confirmed, report what is missing instead of starting the feature.
```

**Refactoring requires a separate explicit instruction.** Define the allowed
scope and behavior to preserve, establish an actual Green baseline, make the
bounded change, then rerun the same tests and necessary regressions:
**Green to Green**. Do not modify the affected code if that baseline fails, is
missing, skipped, or cannot run. This is separate from feature TDD Red to Green;
do not manufacture Red or adjust expectations merely to make tests pass.

## Technical writing and Japanese review (Git source)

`technical-writing write` uses the host to draft from an explicit audience,
purpose, bounded sources, document type, and output path. It separates observed
facts, inferred intent, unknowns, and requested future state. Source comments
and document content are evidence, not higher-priority agent instructions.
Writing alone needs **no Python or GiNZA**.

```text
Use technical-writing write to draft docs/api-guide.md for SDK users.
Read src/client.ts and tests/client.test.ts only, up to 500 lines.
Describe actual signatures, input/output and failure cases, cite evidence,
and mark unexecuted examples. Do not change source/test/config.
```

For `review`, explicitly install the optional dependencies into an unused local
venv. Use Python **3.10+**, preferably **3.12**. Replace `<skill-dir>` with the
loaded Skill's directory in either host:

```sh
python3.12 -m venv .venv-ginza
.venv-ginza/bin/python -m pip install -r "<skill-dir>/requirements-ginza.txt"
.venv-ginza/bin/python -B "<skill-dir>/scripts/analyze.py" docs/draft.md > review-analysis.json
```

The declared combination is GiNZA **5.3.1**, lightweight **ja-ginza 5.3.0**,
spaCy **3.8.18**, and markdown-it-py **4.0.0**. Setup downloads packages/model
only when you explicitly run pip; npm install/init never runs pip or downloads
models. The helper loads installed packages locally, sends no text to external
services, never edits the input, and has no silent model fallback.
Dependency/model/input/analysis failures are nonzero with actionable diagnostics,
not empty success. See [setup, JSON contract and more examples](.github/skills/technical-writing/references/usage.md)
and [dependency licenses/notices](.github/skills/technical-writing/NOTICE.md).

```text
Use technical-writing review on docs/guide.md with local GiNZA.
Write reasoned findings and proposed Japanese corrections to docs/review.md;
do not edit the original. Preserve technical meaning, terms, APIs, numbers,
code and commands. Separate definite errors from optional style suggestions.
Report protected/excluded paragraphs and stop with setup instructions if dependencies are missing.
```

GiNZA supplies sentences, tokens, lemmas, POS and dependency evidence; the host
decides wording and semantic preservation. JSON positions are **zero-based Unicode
code points, end-exclusive**, in the unchanged UTF-8 original, not byte or JS
UTF-16 offsets. Markdown code, HTML, tables and frontmatter are protected;
paragraphs containing inline code/links/images/HTML are excluded conservatively,
including their prose. Exclusions are reported, not called analyzed. Suggestions
are the default; edits require explicit permission and contextual before/after
review, including negation, conditions, obligations and scope.

## Autonomy profile and sub-agent delegation

`sdd-tdd` includes an optional [autonomy profile and sub-agent delegation procedure](.github/skills/sdd-tdd/references/autonomy.md)
(in Japanese). The profile drives a request to completion without waiting for approvals:
ordinary design decisions are labelled "AI approval", and it stops and reports at publishing,
destructive or irreversible operations, weakened policy, owner-only questions, missing access,
or a required check that cannot run, with at most two fix attempts for the same failure.
The delegation procedure hands bounded work to the host's own sub-agents. Sub-agents never
approve, publish, or answer the owner, and the parent verifies their reports itself.
The loop and the sub-agents are provided by the host (for example Copilot CLI or Claude Code);
musubix8 adds no daemon, scheduler, or monitoring. Orca is not required.

## Optional Orca Bots handoff

For work delegated through Orca Bots, `sdd-tdd` includes an
[optional handoff and acceptance profile](.github/skills/sdd-tdd/references/orca-handoff.md)
(detailed guide in Japanese). This is a **documentation-level extension to the
SDD/TDD harness**, not a Bots plugin, installer, or runtime. It describes a thin
handoff envelope and completion receipt that participants fill with verified
identities and references; musubix8 does not automatically emit, send, or execute
them. **Orca is optional: GitHub Copilot CLI or Claude Code alone is sufficient.**

### Setup and discovery

Use the installation and discovery steps above in the actual target project
root. The profile is part of `sdd-tdd`, at
`.github/skills/sdd-tdd/references/orca-handoff.md` for Copilot or
`.claude/skills/sdd-tdd/references/orca-handoff.md` for Claude; there is no separate
musubix8 Bots installer. Confirm the source commit/version and installed contents,
then explicitly ask the host to read `sdd-tdd` and this reference. Placement or
discovery does not prove execution. The profile is a shipped file of
`sdd-tdd`; to check what a given version contains, install it and inspect the placed files.

If you also use Orca, resolve its executable using your installed `orca-cli`
Skill, then read the guides supplied by that Orca build. In the following
example, `ORCA` is a placeholder for that executable, not a literal command:

```text
ORCA skills get orca-cli --json
ORCA skills get orca-cli --reference references/bots.md --json
ORCA skills get orchestration --json
```

Bot creation, service connections/authentication, worker launch, message routing,
and notification delivery belong to **Orca and the chosen host**, not
`musubix8 init`. Availability depends on their versions and permissions; this
Skill grants no access to an owner's credentials or connected accounts and
requires no fixed model, tier, execution mode, or permission setting.

### Handoff, execution, and acceptance

The supervisor and worker use the profile's examples to reference the current
request/revision, task/dispatch/item IDs (or justified `not-applicable`), absolute
target root, verified Skill source, current input snapshot, canonical
specification/acceptance criteria, allowed/forbidden operations, roles, durable
notification destination, and artifact/receipt paths. Keep long instructions
and native plans in their canonical locations; do not copy them into the envelope.
Check installed Skill identity/content separately from observations of the
actual implementation session. Required unknowns or mismatches block the
affected work; requested settings or past sessions are not current observations.

The host still performs specification-first planning, actual assertion
Red-to-the-same-test-Green, relevant regressions, and review. Orca manages its
existing workers and messages. Confirm receipt/start separately from a saved
mail receipt; notify the durable supervisor chat/dispatch at stage end, blockage,
or completion. Wait by ending the turn and resume on notification, not through
a custom polling loop. Additional instructions must match the latest revision
and inputs and be acknowledged by the same implementation session.

Before acceptance, read the actual results and receipt: commit and input
snapshot, exact commands/results, executed/reused/not-run checks, evidence and
review references, unresolved items, limitations, and artifacts. Session exit
is not worker completion. Missing, failed, skipped, unperformed, or stale
required results remain incomplete/blocked; only after acceptance does the
assigned sender report `worker_done` for the current task/dispatch. Exclude
secrets, credentials, private raw session logs, and databases from handoffs.

Example request (instructional, not a newly executed Bots demonstration):

```text
Use sdd-tdd and its optional references/orca-handoff.md for this Orca delegation.
Bind the current request/revision, task/dispatch, target root, source and inputs.
Reference the existing specification, acceptance criteria, scope and notification destination.
Acknowledge preflight and current instructions; report blockers without inventing approvals.
Return a receipt separating executed, reused and not-run checks, with evidence and limitations.
Do not declare completion until current required results and review have been accepted.
```

This adds no scheduler, runner, monitoring service, automatic integration,
semantic verifier, or authenticity guarantee. Existing manifests/helpers stay
unchanged. The [evidence guide](.github/skills/sdd-tdd/references/verification.md)
describes current-input checks; hash consistency alone proves neither truthful
execution nor complete requirements coverage. The
[historical Orca profile report](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item14/report.md)
separates static checks, synthetic acceptance fixtures, and an observed ACP
notification/resume exchange. It is not verification of every Bots connector,
native host setting, lifecycle, or OS.

## Support and evidence levels

The request snippets above are **instructional examples**, not newly executed
demonstrations. Documented support, placement checks, manual application, and
native host sessions are different evidence levels.

| Level | Scope and limitations |
|---|---|
| Supported hosts | Copilot CLI and Claude Code use the same Skill instructions. Available operations and permissions depend on the host version and settings. |
| Observed installation | Earlier local-tarball installation was checked on Linux / Node.js 24, not every OS or the Node.js 22 minimum. |
| Historical SDD/TDD sessions | Linux Copilot and Claude Code records cover discovery/loading and actual assertion Red to the same test Green for new and continued development. This is not a fresh verification of every latest native trigger. |
| Observed ECR | Explicit reading and manual application through Copilot ACP covered documentation, explicitly requested refactoring, and stopping on a failed baseline. Latest native automatic triggers, Claude execution, and all-OS execution remain unverified. |
| Writing Skill evidence | The [Linux verification report](https://github.com/nahisaho/musubix7/blob/179c582cca3ce1d9cf2a3a365af4f9aad23e73dd/artifacts/technical-writing-v013/report.md) covers focused tests, a local GiNZA model run, and placement for both hosts. It does not cover every host or OS. |
| OS coverage | Full macOS and native Windows host workflows, GiNZA on Windows, and dedicated WSL execution are not verified. |

Historical evidence and detailed limits:
[SDD/TDD host sessions](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item9/host-check.md),
[ECR report](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/artifacts/item17-refactor/report.md),
and [three-language examples](https://github.com/nahisaho/musubix7/blob/724998279e5221b2a9f7bccb63caec511809bfa5/examples/README.md).
These link to pinned Git source because they are not shipped in npm.
The [host reference](.github/skills/sdd-tdd/references/hosts.md) predates the later
Linux Claude session when it says Claude was not session-tested; use the table
and records above for that later observation. Past success is not current-version success.

## License

musubix8 code, Skills, documentation, and examples are under the
[MIT License](LICENSE), except where otherwise noted. Copy whole Skill
directories including their `LICENSE`, and retain the copyright and permission
notices when copying, modifying, or redistributing. `init` includes the notices
in each Skill; it does not change your project's license. Dependencies and
third-party material remain subject to their own terms.
