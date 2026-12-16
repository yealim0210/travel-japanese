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
- From qa/: run `npm ci`, `npx playwright install --with-deps chromium webkit`, `npm test`, and `npx playwright test --config=webkit.config.cjs`. Run content-contract.cjs, learning-contract.cjs and audio-contract.cjs with Node; the audio contract requires FFmpeg.
- CI checks syntax and content contracts, decodes mapped audio, runs an initial browser smoke test and then the full regression suite. It stops early after three full-suite failures. Reports and screenshots are retained for 14 days.
- Keep remaining functioning lesson and feedback wrappers unless a specific maintenance benefit justifies change. Compare outputs and run regression before accepting a refactor.
- Removed unreachable old daily/integrated learning engines, obsolete skills panel, unused variables and session CSS; retained historical progress fields. Shared lazy-row markup and date validation reduce divergence. Narrow-screen duplicate CSS declarations were removed while preserving final values.

## Verified checkpoints
- Workflow 49553646769: recovery after failed refactor; 99 browser tests, 216 policy cases, 203 MP3 decodes.
- Workflow 49554207365: syntax and smoke gates passed along with the full regression.
- Workflow 49557123491: unused-code cleanup regression passed.
- Workflow 49558264351: shared phrase/menu markup regression passed.
- Workflow 49559015080: shared date validation regression passed (99 browser tests, 216 policy cases, 203 MP3 decodes).
- Narrow 360px coverage added at 61534bf9e5e51f5b495469a7fbefd58bc8e1f6e6; workflow 49561386585 passed: 132 Chromium cases.

- Workflow 49562413788 (#97): 132 Chromium and 33 WebKit cases; zero npm audit findings.
- Workflow 49564042058 (#102), commit 5eef926830f3a4ee997872d61ad240949bf310b5: npm ci passed, zero audit findings, 136 Chromium and 34 WebKit tests, 216 policy equivalence cases, 203 MP3 decodes and initial smoke test passed. Regression tests cover single hint rendering across stage transitions and bottom action reachability.
- QA actions migrated from v4 to v6 with read-only permissions, checkout credentials not persisted and automatic package-manager caching disabled. Application test Node remains 22. CI #103 passed.

## Outstanding release gates
- Node 24 action-runtime CI passed in #103; npm ci, WebKit and dependency audit passed. No Node 20 action deprecation warning in inspected final log.
- Automated mobile interaction and layout checks passed; completion icon CSS contrast is 6.89:1. Chromium viewport emulation and WebKit do not establish physical-device Safari compatibility.
- Human listening review of Japanese pronunciation, intonation and content/audio alignment. Successful MP3 decode and browser playback do not establish linguistic quality.
- Record approved candidate commit, compare production baseline, and obtain explicit deployment approval.

## Deployment and rollback
1. Verify the exact candidate SHA against successful CI and release gates. Check that main still matches the expected production baseline; stop if it has changed unexpectedly.
2. Export existing learner progress in the current website if possible. Do not clear localStorage or change the key.
3. After explicit user approval only, merge the verified candidate to main without force-pushing and verify the GitHub Pages deployment and live smoke checks.
4. If a release regression occurs, revert the release changes through a new commit restoring the previous verified production tree; verify deployment and live smoke checks again. Preserve history and learner data. A code rollback does not itself roll back browser storage.
5. Keep a record of the candidate SHA, deployment result and rollback SHA.

## Release candidate RC1 (2026-12-15)
- Tested code and QA commit: c6f10b5ffdebd593935bdefa9144c6a6b06b8172. Successful workflow: https://github.com/yealim0210/travel-japanese/actions/runs/49566040578
- 136 Chromium + 34 WebKit tests, initial smoke test, 216 policy cases, 203 MP3 decodes, npm ci and zero npm audit findings passed.
- At pre-release comparison, dev/v40 was 77 commits ahead and zero behind main; 29 changed files, no removed files. Only V40_ARCHITECTURE.md differed from tested commit. Main remained at documented V39 baseline.
- Technical release candidate accepted; deployment not authorized. Human Japanese listening review of pronunciation, intonation and actual spoken text remains outstanding. MP3 metadata checks and browser tests cannot substitute for human listening. No claim of complete linguistic QA or real-device testing.
- Before production promotion, obtain explicit approval including disposition of outstanding listening review; verify candidate diff against tested commit and main baseline again. Do not force-push or reset learner storage.

## Integrated audio checkpoint RC2
- Tested commit 4fcffdd375bd7f569da36f700ac4b50a6321033b, workflow https://github.com/yealim0210/travel-japanese/actions/runs/49661030398 (#113): 372/372 mapped MP3 decodes, 216 learning cases, 136 Chromium, 34 WebKit and smoke passed; dependency audit gate passed. Mapped MP3 total 3,983,652 bytes.
- 154 kanji and 16 signs share 169 new MP3s (半額 shared). Original 203 MP3s preserved. Ten alternative clips and duplicate sign recording are retained on audio/v40-batch at 93ec0ddb289a9879d00b48f739d120efb6f7737b, not mapped in the application. Historical synthesis evidence remains in audio/nemo-batch/report.json. Optional ASR workflow covers the original 203 only; not a release gate or pronunciation certification.
- One-off generation CI excluded from dev. Human listening and physical-device verification remain outstanding. No production promotion authorized.

## Reusable audio preparation
- QA #114 passed on 324084091dd670a61e6cb3137d2846e4762af492: https://github.com/yealim0210/travel-japanese/actions/runs/49662770855 (372 decodes, 216 policy cases, 136 Chromium, 34 WebKit, smoke).
- Run python tools/nemo-produce.py --out /tmp/tabi-audio to plan only. With --generate and the previously used local Nemo engine on port 50121 plus FFmpeg, generate missing unique text to a separate directory. Use phonetic audioReading for numeric/particle ambiguities; optional audioSource and audioSpeaker are source fields. Review the plan/report, integrate approved files and update content and evidence explicitly. Existing MP3s are never overwritten. No additional CI workflow. Engine mora comparison is not human pronunciation certification.

## Technical release checkpoint RC3
- Tested candidate 13da2033b13025d7d71bf3df0c882caf8939a0e3, QA #116: https://github.com/yealim0210/travel-japanese/actions/runs/49670589971. All steps passed: 372 MP3 decodes, 216 policy cases, 136 Chromium + 34 WebKit tests, smoke and security gate. Reusable planner ran against actual content (0 pending, 0 reuse) and offline fixtures (deduplication, reuse, reading overrides, long vowels, conflicts, missing files, preservation).
- New producer engine integration has not been executed; historic batch production was verified separately. Human listening of new clips and comparison candidates, and physical-device testing remain unverified. No further code changes required for known automated failures. Production approval remains mandatory.

## Content expansion handoff
- New audio plan/report file fields are repository-relative audio/nemo-generated/<24 hex>.mp3; the staging directory contains the corresponding basenames. After reviewing the entire staged batch, run python tools/nemo-produce.py --out /tmp/tabi-audio --integrate. It checks current plan, staged evidence, reading keys, hashes and MP3 decode; copies only new files; links reused/new paths; merges evidence; regenerates the catalog. It rolls back touched files on ordinary errors, does not overwrite existing MP3s, and does not commit or deploy. Use a development checkout; review git diff and run existing QA before promotion. Preserve prior report rows and existing files. The QA contract checks mapped evidence, hashes and decodes; generation-only fields are excluded from runtime projections. All six learning content types require audio.
- Existing numeric filenames and historical evidence are unchanged. No new workflow. Expansion fixtures derive order and numeric IDs from current content; retain legacy ID checks. Engine synthesis and human listening remain separate checks.

## Final technical verification (2026-12-16)
- QA #120 passed at 7521f9177ca3fdd9031fe9676c910be1c11756f7: https://github.com/yealim0210/travel-japanese/actions/runs/49677754428. FFmpeg ordering and JSON serialization fixes verified; offline integration and browser regression passed.
- Live Nemo smoke test passed in the existing isolated audio/v40-batch workflow #5: https://github.com/yealim0210/travel-japanese/actions/runs/49678596459. Exact producer and builder copied from tested dev commit; 2 synthesized and integrated clips (病院 0.792s, 大丈夫ですか？ 1.392s), 1 reused link, original hash preserved, generated catalog and report verified, second integration no-op. Test content remained isolated. Engine image ID sha256:2c78739e95157d48fda4a938e4690d0f3e0d2f583bf8eb054fbabbf9f00dd7c6. No actual human listening or physical-device verification.
- All known technical verification gates completed; no additional feature work required. Human audio review, physical-device verification and explicit production approval remain. Main not promoted.

## User listening review (2026-12-16)
- All ten original/candidate pairs reviewed by user: replace 043, 150, 155, 170, 172, 175, 199; retain 051, 154, 171; none rejected both.
- Original paths and content mappings retained; selected candidate blobs replace seven MP3 files. Prior originals and engine records remain recoverable at 08962bbbdae56f22f1e827e7ca42e3b5799008f9. Detailed review and original metadata: audio/listening-review-v40.json. Re-run existing QA before production approval.

## Production release acceptance (2026-12-16)
- User explicitly approved production release. Main fast-forwarded to reviewed runtime commit b4a1f8341e50eafcc0f5383b2525bb115ed85b94; previous main retained at backup/pre-v40-20261216 (48c6b610733d3a416c82fac8e08f4287923d0bcf).
- CI #121 passed: 372 MP3 decodes, 216 learning-policy cases, 136 Chromium, 34 WebKit, 1 initialization smoke; offline audio plan and import contracts passed.
- User reported all five preview mobile checks passed, no issues; after production deployment user confirmed updated UI, prior progress retention and audio playback were all normal. Production browser checks are user-reported, not independently observed by the assistant.
- Preview repository and rollback branch retained; no further feature changes requested.
