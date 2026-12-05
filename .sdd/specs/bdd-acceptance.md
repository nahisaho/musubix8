# BDD acceptance scenarios

Approval: AI approval for this implementation, 2026-12-05. This is not human approval.

## Purpose and exclusions

Add behavior-driven acceptance scenarios to the existing SDD/TDD process without replacing EARS requirements, native test runners, current verification evidence, or host planning. Scenarios are concrete examples tied to stable requirements. This change does not add a Gherkin parser, test runner, application-specific browser harness, or automatic proof of test execution.

## Acceptance requirements

| REQ ID | EARS requirement | Acceptance condition and counterexample | Test |
|---|---|---|---|
| REQ-BDD-001 | When a feature has user-observable behavior, the SDD/TDD workflow shall support stable Given/When/Then scenario IDs linked to existing EARS requirement IDs. | A requirement may have multiple scenarios; a scenario describes an observable outcome. EARS requirements remain the canonical requirement statements. Counterexample: replacing the requirement table with duplicated prose scenarios. | TEST-BDD-DOCS |
| REQ-BDD-002 | When an opt-in contract declares behavior scenarios, the contract checker shall verify each scenario-to-requirement-to-test mapping and reject missing, unknown, duplicate, or inconsistent mappings. | Scenario mappings are declared by scenario rows and `BDD-TEST` markers and must agree with existing REQ/TEST links. An escaped pipe stays inside its cell, and a trailing table delimiter is optional. Contracts without scenario rows or markers retain their previous behavior. Counterexample: an escaped pipe supplies a missing Then cell, an unlinked scenario passes, or a marker referring to an unrelated REQ/TEST pair passes. | TEST-HARD-BDD-TRACE, TEST-BDD-TABLE-PIPES |
| REQ-BDD-003 | When a behavior scenario is selected for verification, the workflow shall execute it through the project's native runner and record current results using the existing evidence process. | Tests exercise a public user-facing boundary when available; the marker alone is not evidence that a test ran or passed. Counterexample: treating a parsed marker or stale result as execution proof. | TEST-BDD-DOCS |
| REQ-BDD-004 | When a project has user-facing flows, the behavior verification guide shall describe readiness checks, real-path execution, observable evidence, isolation, cleanup, and feature-map maintenance. | Verification instructions include side effects as well as visible outcomes and preserve evidence during cleanup. Counterexample: a final screenshot without the actions or resulting state. | TEST-BDD-DOCS |
| REQ-BDD-005 | When an evidence manifest declares behavior scenarios and their checks, the evidence helper shall report each scenario as pass, fail, stale, or unverified based on its linked current check results. | All linked checks must pass against current inputs; absent or incomplete execution is unverified, including an explicit pre-execution incomplete record without a command; a failed execution is fail, and changed commands or inputs in executed records are stale. Counterexample: a scenario appears passed because its ID marker exists or a linked result is old. | TEST-HARD-BDD-EVIDENCE, TEST-BDD-PENDING |
| REQ-BDD-006 | When an evidence manifest declares scenarios, the evidence helper shall reject executed results whose recorded scenario IDs differ from the current set of scenario IDs linked to the check. | Order does not matter; added, removed, duplicated, or missing bindings make an executed result stale. An unexecuted placeholder and a manifest without scenarios remain compatible. Counterexample: reassigning a scenario to an unrelated passing check reports pass without new verification. | TEST-BDD-EVIDENCE-SCOPE |
| REQ-BDD-007 | When a check declares required Node test names, the evidence helper shall accept a passing result only if its recorded native test report shows exactly one passing test for each required name and no skips or todos. | A complete report is read from the project and checked against its recorded hash. Suites and test-file wrappers are not test cases. A missing, changed, or inconsistent report cannot pass. Checks without required names do not need a native report. Counterexample: Node returns exit 0 for an empty selection and the gate accepts the file wrapper as a required test. | TEST-BDD-NAMED-NODE |

## Behavior scenarios

| Scenario ID | REQ ID | Given | When | Then |
|---|---|---|---|---|
| SCN-BDD-001 | REQ-BDD-002 | A specification defines a scenario for a requirement, and a test declares the matching scenario and TEST IDs | The opt-in contract is checked | The contract is accepted only when the scenario, REQ, TEST, and existing REQ/TEST link agree |
| SCN-BDD-002 | REQ-BDD-002 | A specification defines a scenario without a matching test declaration, or its declaration points to a different requirement | The opt-in contract is checked | The contract is rejected with a non-success result |
| SCN-BDD-003 | REQ-BDD-001 | A feature requirement has distinct user-observable examples | The author writes its specification | Stable Given/When/Then scenarios reference the canonical EARS REQ IDs without duplicating requirement statements |
| SCN-BDD-004 | REQ-BDD-003 | A scenario has a native test and a public interface can be driven | The selected scenario is verified | The native runner's observed result and required side effects are recorded; a marker alone is not treated as execution evidence |
| SCN-BDD-005 | REQ-BDD-004 | A project has user-facing flows and a documented verification route | A maintainer checks an affected flow or performs a verification-skill maintenance pass | Readiness, real-path execution, evidence, cleanup, and feature-map state are checked and gaps remain explicit |
| SCN-BDD-006 | REQ-BDD-005 | A verification manifest maps a scenario to current check results | The evidence helper checks the manifest | The scenario is reported as pass, fail, stale, or unverified according to the linked results |
| SCN-BDD-007 | REQ-BDD-005 | A scenario check has an incomplete unexecuted record with no command | The evidence helper checks the manifest | The scenario is unverified and the gate remains incomplete |
| SCN-BDD-008 | REQ-BDD-006 | Two scenarios have current passing results for different checks | A scenario is reassigned to the other passing check without recording new results | The reassigned scenario is stale and the gate remains incomplete |
| SCN-BDD-009 | REQ-BDD-007 | A Node check requires test names and the selector runs no matching test cases | The runner exits zero and the result is checked against its report | The evidence is unverified because the file wrapper cannot satisfy a test name |

## Design decisions

- Keep EARS as the requirement form and represent scenarios in a separate table with stable `SCN-...` IDs.
- Reuse the native test runner and evidence manifest. The optional contract checker verifies declared traceability only; it does not run tests, parse test semantics, or establish that a marker is attached to an executed assertion.
- Allow an evidence manifest to opt into explicit scenario-to-check mappings; derive scenario status from current check results without changing legacy manifests.
- Bind executed results to the set of scenarios linked to that check. Use an opt-in native Node reporter to check required names without replacing the runner or requiring reports from other verification paths.
- Extend the existing contract format additively. Existing contracts without scenario rows and `BDD-TEST` markers remain valid.
- Prefer observable behavior through the public UI, CLI, API, or other real user boundary. Use lower-level tests only where no practical user-facing route exists.
- The behavior verification procedure is reusable guidance. Each target project owns its launch command, readiness check, drive steps, evidence location, and cleanup.

## Assumptions and unresolved questions

- Scenario table cells use the explicit columns shown above; `Given`, `When`, and `Then` contain concrete, non-empty conditions and outcomes.
- The existing comment marker syntax is adequate for the first traceability increment. No separate Gherkin dependency is required.
- Browser automation and app-specific harness generation remain project-specific and are not introduced by this change.
