# V40 migration
Baseline: V39 48c6b610733d3a416c82fac8e08f4287923d0bcf. Production main remains unchanged until final acceptance.

## Phase 1: content and runtime extraction
- Ten category packs are the authored content source; curriculum.json contains role sequences, exercises, patterns and diagnosis.
- build-content.cjs validates and generates the compatibility catalog. Do not edit the generated file.
- index.html, style.css and app.js preserve the V39 runtime and presentation. This is an intermediate compatibility stage, not a completed rewrite.
- Preserve all historical IDs, storage key and unknown state fields, original image and audio.
- Existing orphan legacy utterance 持っていません。 has no ruby mapping; exception explicitly retained pending content review.
- New pack contract uses synthetic ramen content and does not add public content.

## Remaining work
- Full regression of extraction before rewriting modules.
- Consolidate storage, audio, learning and navigation responsibilities; remove wrapper layers with regression evidence.
- Shared UI and CSS consolidation; data-driven screen and content dispatch.
- Browser expansion test, migration/backup and accessibility checks, mobile screenshots, final deployment verification.
- Report authored and generated sizes separately. File splitting alone is not optimization; 100–130k characters is an estimate, not a hard constraint.

## Screen dispatch consolidation
- Learning policy checkpoint: 216 equivalence cases; browser workflow 49536379466 succeeded.
- Consolidated navigation, rendering, record settings, speaker decoration, phrasebook/kanji/role screen hooks into direct functions. No intended visual change. Browser regression required before release.
- Remaining: lesson flow wrappers, CSS cascade consolidation, explicit module boundaries and actual expansion/rendering performance QA. Do not promote main without user approval.

## CSS consolidation checkpoint
- Lesson lifecycle regression 49542142004 passed.
- Consolidated obsolete root tokens and redundant unconditional declarations; kept media queries, shorthand-sensitive declarations, and existing layout. Added system Japanese font fallback. Visual and browser regression still required.
- No main promotion. User deleted scheduled continuation; continue interactively.

## Integrated regression checkpoint (2026-12-15)
- Workflow 49548975143: 96 browser tests, 216 learning equivalence cases, 203 MP3 decodes passed. Existing-category expansion, named lesson rendering stages and damaged-progress recovery verified.
- Recovery preserves unreadable original data and blocks normal writes until an explicit valid import; backup is verified before replacement.
- Next changes: safe content IDs, immutable role input, progress setting and calendar-date validation. These require a new successful CI run.
- Remaining release gates: review actual Japanese pronunciation (not covered by MP3 decode), inspect mobile visual evidence, review remaining technical debt, document release and rollback. Production main is unchanged.
