# Changelog

English | [日本語](CHANGELOG-ja.md)

## musubix8 0.1.1

- Fixes the optional BDD contract check so scenario tables accept escaped pipes (`\|`) inside cells and rows without a trailing delimiter. The EARS form check now uses the same table parsing.
- Expands the `sdd-tdd` guidance for choosing risk-based counterexamples, confirming that Red reaches the intended assertion rather than failing during setup, and keeping performance measurements separate from functional pass/fail.
- Adds guidance for UI design, browser acceptance checks, external inputs and permissions, and troubleshooting test, build, and CI failures. These are instructions for the agent, not new automated gates.
- Updates the [Japanese application development guide](docs/application-development-guide-ja.md) with a quick start and a side-by-side pstack experiment that explains what the comparison did and did not verify.

### Post-release validation — 2026-12-05

A synthetic order, inventory, payment, shipping, and refund ledger was built using
musubix8 0.1.1 on Node.js 24 and SQLite. All 15 tests passed with no skips. All 12
requirements passed the EARS form check, all `REQ → SCN → TEST` links passed the
contract check, and current evidence reported all 12 scenarios as passing.

Four processes handled 80 orders, retrying 139 revision conflicts while preserving
inventory, refund, and audit consistency. An inventory persistence bug involving a
reserved product ID was reproduced and fixed in the trial app, not in musubix8.
No musubix8 defect was observed in this trial. It did not cover crash recovery
after forced termination, live payments, production authentication, or sustained load.

## musubix8 0.1.0

- First musubix8 release, based on musubix7 0.1.8. The npm package is `musubix8`, and `musubix8 init` installs the three Skills for Copilot CLI and Claude Code.
- Keeps the EARS requirements and Red → Green TDD workflow, and adds optional Given/When/Then scenarios with `REQ → SCN → TEST` traceability and guidance for verifying real UI, API, and CLI behavior.
- Adds per-scenario evidence states and checks that executed results match the current scenario mapping. Old scenario results without the required bindings must be rerun. An optional Node test reporter verifies that named test cases actually passed.
- Ships the [Japanese application development guide](docs/application-development-guide-ja.md). GitHub Actions verifies release sources and archives only; npm publishing is manual.

## Inherited musubix7 history

The versions below belong to musubix7. Published dates are **UTC**, from
[npm publication records](https://registry.npmjs.org/musubix7) and the linked
GitHub Release, not commit dates.

### 0.1.8 - 2026-11-29

Owner requests [#45](https://github.com/nahisaho/musubix7/issues/45) and
[#46](https://github.com/nahisaho/musubix7/issues/46).

- Added to `sdd-tdd` an optional autonomy profile and sub-agent delegation procedure
  (`references/autonomy.md`, in Japanese; linked from `SKILL.md` and `references/hosts.md`)
  ([#45](https://github.com/nahisaho/musubix7/issues/45)). The profile drives a request to
  completion, labels ordinary design decisions "AI approval", and stops and reports at
  publishing, destructive or irreversible operations, weakened policy, owner-only questions,
  missing access, or a required check that cannot run. The delegation procedure hands bounded
  work to the host's own sub-agents. It is guidance in Skill text, not an enforced mechanism.
- Release preparation ([#46](https://github.com/nahisaho/musubix7/issues/46)): `package.json` is
  0.1.8, and the archive-bound `README.md` / `README-ja.md` and this changelog contain no
  statement that changes truth on publication (registry state is left to
  `npm view musubix7 dist-tags`).
- Shipped-file differences from the real 0.1.7 archive (compared entry by entry): added
  `.github/skills/sdd-tdd/references/autonomy.md`; changed `.github/skills/sdd-tdd/SKILL.md`,
  `references/hosts.md`, `README.md`, `README-ja.md` and `package.json`. All other entries
  (CLI, other Skills, helpers including `ears.mjs`, GiNZA helper, licenses) are byte-identical
  to 0.1.7. The archive has 29 entries (28 in 0.1.7). Git-only changes (`docs/`, `examples/`,
  tests, changelogs) are not in the archive.
- Not done: real-host (Copilot/Claude) runs of the autonomy profile or sub-agent delegation,
  a full autonomous end-to-end run, Node 22 run, OS matrix, GiNZA rerun.

### 0.1.7 - 2026-11-29 (published on npm; tag and GitHub Release created)

Owner requests [#42](https://github.com/nahisaho/musubix7/issues/42),
[#43](https://github.com/nahisaho/musubix7/issues/43) and
[#44](https://github.com/nahisaho/musubix7/issues/44). The
[`v0.1.7` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.7) (commit `684cc2d`) and the
[GitHub Release](https://github.com/nahisaho/musubix7/releases/tag/v0.1.7) exist. The owner
published 0.1.7 to npm manually; the registry time is **08:01:08.953Z UTC** (**17:01:08 JST**)
and `latest` is 0.1.7 as checked on 2026-11-29 08:03 UTC. The registry archive
(`musubix7-0.1.7.tgz`, 66,577 bytes, 28 entries, SHA256
`634cfa542e7ad6da626c82161ba75c7dfaa81d0825de2b9c6f54da6681930f10`) matches the archive
attached to the Release and the shipped files at the tag (all 28 entries compared).

- Added the optional `sdd-tdd` helper `scripts/ears.mjs check [--strict] <spec.md>...`: it
  reads only the given files and checks the sentence form of `REQ ID | EARS requirement | ...`
  rows against the five EARS patterns and the combined form (one response, subject,
  ambiguous-word warnings); old-format rows are reported as skipped, not passed. It is not a
  gate and not an EARS standard validator; passing does not mean complete or correct. The
  Japanese check is a heuristic based only on the non-standard mapping in `references/interview.md`
  ([#42](https://github.com/nahisaho/musubix7/issues/42)).
- Release preparation ([#43](https://github.com/nahisaho/musubix7/issues/43)): `package.json` is
  0.1.7, and the archive-bound `README.md` / `README-ja.md` were rewritten so that no statement
  changes truth when 0.1.7 is published (registry state is left to `npm view musubix7 dist-tags`;
  0.1.6 and 0.1.5 remain as dated history). Therefore no README correction is needed after publication.
- Shipped-file differences from the real 0.1.6 archive (compared entry by entry): added
  `.github/skills/sdd-tdd/scripts/ears.mjs`; changed `.github/skills/sdd-tdd/SKILL.md`,
  `references/helpers.md`, `references/interview.md`, `references/workflow.md`, `README.md`,
  `README-ja.md` and `package.json`. All other entries (CLI, other Skills, `contract.mjs`,
  `tdd.mjs`, GiNZA helper, licenses) are byte-identical to 0.1.6.
- Archive `musubix7-0.1.7.tgz`: 66,577 bytes, 28 entries (27 in 0.1.6), SHA256
  `634cfa542e7ad6da626c82161ba75c7dfaa81d0825de2b9c6f54da6681930f10`. Git-only changes (`docs/`, `examples/`, tests, changelogs) are not in the archive.
- Not done: real-host (Copilot/Claude) runs of the EARS check, Node 22 run, OS matrix, GiNZA rerun.

### 0.1.6 - 2026-11-29 (tag, GitHub Release and npm published)

Owner requests [#37](https://github.com/nahisaho/musubix7/issues/37),
[#38](https://github.com/nahisaho/musubix7/issues/38),
[#39](https://github.com/nahisaho/musubix7/issues/39),
[#40](https://github.com/nahisaho/musubix7/issues/40) and
[#41](https://github.com/nahisaho/musubix7/issues/41). The
[`v0.1.6` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.6) and the
[GitHub Release](https://github.com/nahisaho/musubix7/releases/tag/v0.1.6) exist. The owner
published 0.1.6 to npm manually; the registry time is **07:36:17.843Z UTC** (**16:36 JST**)
and `latest` is 0.1.6 as checked on 2026-11-29 07:38 UTC. The registry archive
(`musubix7-0.1.6.tgz`, 61,190 bytes, 27 entries, SHA256
`ce9b263bd3a72df6c4d9a311137057a044dafa3fcb376a3294d9f048cce2a08d`) matches the archive
attached to the Release and the shipped files at the tag (all 27 entries compared). The
README inside the published archive (the npm package page) is the pre-publication text
("Unreleased candidate, `latest` is 0.1.5"); the corrected `main` README is Git-only.

- `sdd-tdd` guides EARS-form requirement sentences (five patterns plus combinations,
  Japanese mapping as non-standard guidance), one requirement per REQ ID, explicit
  subject, concrete values, and the table `REQ ID | EARS requirement | acceptance
  condition and counterexample | test`. Acceptance, counterexample and REQ-to-test rules are unchanged.
- `existing-code-requirements` may use EARS for current observed behaviour while
  keeping facts, inferred intent, unknowns and requested future states separate.
- Skill text only: no parser, validator, CLI or gate. EARS syntax is not mechanically
  validated and EARS-shaped does not mean complete; completeness is a spec-review check
  ([#37](https://github.com/nahisaho/musubix7/issues/37)).
- Corrected the README/CHANGELOG state for published 0.1.5 and made the guide link
  absolute ([#38](https://github.com/nahisaho/musubix7/issues/38)).
- Set version 0.1.6 and prepared the release
  ([#39](https://github.com/nahisaho/musubix7/issues/39)); tag and GitHub Release
  ([#40](https://github.com/nahisaho/musubix7/issues/40)).
- Recorded the npm publication of 0.1.6 in README/CHANGELOG
  ([#41](https://github.com/nahisaho/musubix7/issues/41)). files differ from the 0.1.5 archive: `sdd-tdd` `SKILL.md`,
  `references/interview.md`, `references/workflow.md`; `existing-code-requirements`
  `SKILL.md`; `README.md`; `README-ja.md`; `package.json`. Git-only changes since 0.1.5
  (`docs/` guides, `examples/`) are not in the archive; the allowlist stays 27 entries.

### [0.1.5](https://www.npmjs.com/package/musubix7/v/0.1.5) - 2026-11-29

Published to npm at **05:07:25.703Z UTC** (**14:07 JST**) for
[#36](https://github.com/nahisaho/musubix7/issues/36). Verified with `npm view`:
`latest` and dist-tags are **0.1.5**. The registry archive (58,445 bytes, 27 entries,
SHA256 `2569e5ee61ea8c64118195ca506652cb6101bd9931f9eb6a675a711e10d632b5`) matches the
prepared archive byte for byte. The
[`v0.1.5` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.5) points to
`04cc365e521f8b0af3eb625c99c45c26725c3583`. No GitHub Release has been created.

- Added shared Japanese Markdown bold-spacing guidance to `technical-writing`
  write/review: one outside ASCII space beside Japanese prose, boundary examples,
  protected text and minimal suggestions, without claiming a GiNZA grammar verdict
  ([#35](https://github.com/nahisaho/musubix7/issues/35)).
- Prepared version 0.1.5 and bilingual release documentation, preserving the
  existing CLI, three Skills, optional dependencies and 27-file MIT distribution.
  GiNZA, Orca handoff and Windows corrections are inherited, not new features.
- Since the immutable `v0.1.4` source, Git-only changes also added the Japanese
  AI coding guide and shopping-site example. They are not bundled in npm;
  the READMEs link to the guide on GitHub.

### [0.1.4](https://www.npmjs.com/package/musubix7/v/0.1.4) - 2026-11-28

Manually published by the owner to npm at **04:56:12.148Z** (**13:56:12.148 JST**).
As checked on **2026-11-28**, npm `latest` is **0.1.4**.

- Prepared a candidate from public `main`
  (`179c582cca3ce1d9cf2a3a365af4f9aad23e73dd`) for
  [#33](https://github.com/nahisaho/musubix7/issues/33): bumped the package
  manifest from 0.1.3 to 0.1.4 and clarified bilingual release/package documentation.
- Preserved the existing 27-file distribution allowlist, CLI, all three complete
  Skills and MIT notices. Optional Orca handoff, GiNZA technical writing and
  Windows corrections are inherited source, not newly introduced by this change.
  Changelogs/development evidence and Python environments/models remain outside npm.
- The registry archive is byte-identical to the verified archive (SHA256
  `35704845f78dcfe1ea0fd2675404cda079135a94d894c35093818a8986ed7dfb`).
  All 27 files match source `d143ee1b35db199f3036534ff69905f2f2e1de02` at
  the immutable annotated [`v0.1.4` tag](https://github.com/nahisaho/musubix7/tree/v0.1.4).
  No separate GitHub Release exists for this tag. The archive retains preparation-time
  README wording; this publication-state documentation follow-up is not part of that archive.

### [0.1.3](https://www.npmjs.com/package/musubix7/v/0.1.3) - 2026-11-27

Published to npm at **00:51:35.173Z** (**09:51:35.173 JST**).
At the **2026-11-28** status check before 0.1.4 publication, npm `latest` was **0.1.3**, and the
[`v0.1.3` source tag](https://github.com/nahisaho/musubix7/tree/v0.1.3) exists.
A separate GitHub Release has not been published for this tag.
The source changes below describe Git `main`;
the published archive's equivalence to current source has not been verified.

- Added the [`technical-writing` Skill](.github/skills/technical-writing/SKILL.md):
  host-led `write` for evidence-backed technical documents and `review` for
  Japanese suggestions backed by optional local GiNZA analysis. Writing needs
  no Python; review dependencies/model require explicit setup, never npm
  install/init downloads. See [#25](https://github.com/nahisaho/musubix7/issues/25).
- Included the third complete Skill, helper, optional requirements and license
  notices in the installer/package candidate. Existing edit protection,
  all-target preflight and identical-rerun no-op behavior are preserved.
- Fixed Windows development checks: nonempty LF/CRLF extraction, safe npm CLI
  launch/error reporting, file-URL imports, capability-scoped symlink skips and
  LF/CRLF tar listings without weakening filename, byte, license or version checks
  ([#26](https://github.com/nahisaho/musubix7/issues/26),
  [#27](https://github.com/nahisaho/musubix7/issues/27)).
- Owner-confirmed native Windows correction acceptance on 2026-11-27 at
  `83003da`: **55 passed, 0 failed, 7 explicitly capability-scoped symlink skips**;
  actual native `tar.exe` archive acceptance/rejection was also confirmed.
  [#26 acceptance](https://github.com/nahisaho/musubix7/issues/26#issuecomment-7206626370)
  and [#27 acceptance](https://github.com/nahisaho/musubix7/issues/27#issuecomment-7206626402)
  supersede earlier "native untested" correction reports. Skips are not link-safety
  passes; this does not establish all-OS/full-host-workflow or Windows GiNZA/model
  coverage. Broader acceptance remains open in
  [#15](https://github.com/nahisaho/musubix7/issues/15).

### [0.1.2](https://github.com/nahisaho/musubix7/releases/tag/v0.1.2) - 2026-11-26

- Corrected, verified **21-file** distribution, published by the owner:
  `musubix init`, `sdd-tdd`, `existing-code-requirements`, MIT notices and
  English/Japanese READMEs. The registry tarball matched the verified candidate
  byte for byte. It does **not** contain `technical-writing`.
- [npm 0.1.2](https://www.npmjs.com/package/musubix7/v/0.1.2) was published at
  **23:44:00Z**; the GitHub Release at **23:49:02Z**
  (both **2026-11-27 JST**).

### 0.1.1 / 0.1.0 - 2026-11-26

- npm publication times: [0.1.1](https://www.npmjs.com/package/musubix7/v/0.1.1)
  at **22:45:42Z**; [0.1.0](https://www.npmjs.com/package/musubix7/v/0.1.0)
  at **22:11:11Z** (both **2026-11-27 JST**).
- Both published archives contained the older **eight-file** distribution:
  no `musubix` CLI, `existing-code-requirements` Skill or intended license files.
  They did not ship the later complete implementation, regardless of tag or
  draft Release descriptions. **0.1.2** was the corrected replacement;
  npm `latest` is now **0.1.4**.
