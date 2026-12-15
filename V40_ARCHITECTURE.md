# TABI NOTE V40 architecture and release preparation

Production baseline: V39 `48c6b610733d3a416c82fac8e08f4287923d0bcf`.
Development branch: `dev/v40`. Do not promote main without user approval.

## Runtime and content
- Author content in ten category packs under content/ and curriculum.json. Preserve historical IDs. Run `node tools/build-content.cjs` to regenerate catalog.generated.js and `node tools/build-content.cjs --check` to verify it. Never manually edit generated output.
- The HTML loads generated content, core/storage.js, core/audio.js, core/learning.js and app.js in that order. style.css owns presentation. This is an incremental compatibility architecture, not a complete rewrite.
- Keep the storage key travelJapanese40_v1, unknown historical fields, existing audio and illustrations. Damaged storage blocks normal writes; export the raw data before restoring a validated backup. The original raw value is copied and verified before replacement.
- New content IDs, settings and calendar dates are validated; role generation does not mutate curriculum input. Existing-category listening additions receive role coverage.
- The historical utterance 持っていません。 retains its explicit missing-ruby exception until pedagogical review.

## Maintenance and QA
- From qa/: install the declared test dependency, install Chromium through Playwright, and run npm test. Run content-contract.cjs, learning-contract.cjs and audio-contract.cjs with Node; the audio contract requires FFmpeg.
- CI checks syntax and content contracts, decodes mapped audio, runs an initial browser smoke test and then the full regression suite. It stops early after three full-suite failures. Reports and screenshots are retained for 14 days.
- Keep remaining functioning lesson and feedback wrappers unless a specific maintenance benefit justifies change. Compare outputs and run regression before accepting a refactor.
- Removed unreachable old daily/integrated learning engines, obsolete skills panel, unused variables and session CSS; retained historical progress fields. Shared lazy-row markup and date validation reduce divergence. Narrow-screen duplicate CSS declarations were removed while preserving final values.

## Verified checkpoints
- Workflow 49553646769: recovery after failed refactor; 99 browser tests, 216 policy cases, 203 MP3 decodes.
- Workflow 49554207365: syntax and smoke gates passed along with the full regression.
- Workflow 49557123491: unused-code cleanup regression passed.
- Workflow 49558264351: shared phrase/menu markup regression passed.
- Workflow 49559015080: shared date validation regression passed (99 browser tests, 216 policy cases, 203 MP3 decodes).
- Narrow 360px coverage added at 61534bf9e5e51f5b495469a7fbefd58bc8e1f6e6; workflow 49561386585 pending at document update. Expected 132 full-suite cases, not yet verified.

## Outstanding release gates
- Latest CI success; dependency lockfile and deterministic installation; dependency security review.
- WebKit compatibility and mobile visual review. Chromium viewport emulation is not physical-device or Safari verification.
- Human listening review of Japanese pronunciation, intonation and content/audio alignment. Successful MP3 decode and browser playback do not establish linguistic quality.
- Record approved candidate commit, compare production baseline, and obtain explicit deployment approval.

## Deployment and rollback
1. Verify the exact candidate SHA against successful CI and release gates. Check that main still matches the expected production baseline; stop if it has changed unexpectedly.
2. Export existing learner progress in the current website if possible. Do not clear localStorage or change the key.
3. After explicit user approval only, merge the verified candidate to main without force-pushing and verify the GitHub Pages deployment and live smoke checks.
4. If a release regression occurs, revert the release changes through a new commit restoring the previous verified production tree; verify deployment and live smoke checks again. Preserve history and learner data. A code rollback does not itself roll back browser storage.
5. Keep a record of the candidate SHA, deployment result and rollback SHA.
