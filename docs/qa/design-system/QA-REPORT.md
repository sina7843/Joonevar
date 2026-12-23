# Design system v1.0.4 — final QA report

HEAD 52b412c (branch `design-system-v1`)

## Commands run

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run check:ds` | no forbidden styles |
| `node tools/browser-tests.mjs` (isolated DB, production build) | 281/281 (280 in the full run; the 1 failure was the suite's own new wait losing a response body on a streamed redirect, fixed and rerun with 3 more suites, 29/29) |
| `node --test tests/db/*.test.ts` (79 files, throwaway Postgres 16) | 644/644 (backup-restore on the local Postgres) |
| `node --test tests/domain/*.test.ts` | 469/469 |
| `node --test tests/ui/*.test.ts` | 35/35 |
| `node --test tests/config/*.test.ts` | 19/20. The failing test reads `prompts/prompt-manifest.json`, which commit `74f75a8` removed; not changed here |
| `node tools/qa-key-screens.mjs` (+ kept cross-flow DB for K11, K18) | 41 screens compared, evidence refreshed |
| `node docs/design-system/qa/ds-audit.mjs` | FAIL 0 · REVIEW 3 · OK 9 |

## Summary

- Audit: FAIL 0 · REVIEW 3 · OK 9. The REVIEW items stay open; this report does not close them.
- Fix-pack tracker (454 findings): FIXED 370 · PARTIAL 81 · OPEN 1 · DECIDED_NO 2.
- Key screens: 41 references compared; 0 with no structural difference. The rest have listed differences in their `*.diff.md`.
- Stylesheets, tokens, fonts, brand files, the status keys and the icons match v1.0.4 (audit OK rows).
- **Not done:** the OPEN and PARTIAL rows are real remaining work. Most need stored data or a product decision (see Gaps); the rest are smaller component or wording differences named in each row note. The design-system work is therefore not complete, even with the audit at 0 FAIL.

## Fix-pack themes

| Theme | FIXED | PARTIAL | OPEN | DECIDED_NO |
|---|---|---|---|---|
| T01 | 7 | 0 | 0 | 0 |
| T02 | 18 | 0 | 0 | 0 |
| T03 | 12 | 0 | 0 | 0 |
| T04 | 9 | 1 | 0 | 0 |
| T05 | 29 | 0 | 0 | 0 |
| T06 | 26 | 2 | 0 | 0 |
| T07 | 9 | 2 | 0 | 0 |
| T08 | 11 | 0 | 0 | 0 |
| T09 | 12 | 1 | 0 | 0 |
| T10 | 10 | 3 | 0 | 0 |
| T11 | 10 | 2 | 0 | 0 |
| T12 | 15 | 2 | 0 | 0 |
| T13 | 9 | 3 | 0 | 0 |
| T14 | 8 | 4 | 0 | 2 |
| T15 | 17 | 2 | 0 | 0 |
| T16 | 13 | 2 | 0 | 0 |
| T17 | 6 | 2 | 0 | 0 |
| T18 | 4 | 0 | 0 | 0 |
| T19 | 5 | 1 | 0 | 0 |
| T20 | 8 | 3 | 0 | 0 |
| T21 | 16 | 8 | 0 | 0 |
| T22 | 16 | 9 | 0 | 0 |
| T23 | 6 | 6 | 0 | 0 |
| T24 | 8 | 7 | 0 | 0 |
| T25 | 6 | 2 | 0 | 0 |
| T26 | 8 | 3 | 0 | 0 |
| T27 | 6 | 2 | 0 | 0 |
| T28 | 15 | 1 | 1 | 0 |
| T29 | 10 | 4 | 0 | 0 |
| T30 | 20 | 2 | 0 | 0 |
| T31 | 8 | 0 | 0 | 0 |
| T32 | 3 | 4 | 0 | 0 |
| T33 | 6 | 2 | 0 | 0 |
| T34 | 4 | 1 | 0 | 0 |

## Key screens

Evidence: `docs/qa/design-system/key-screens/` (`*.ref.png`, `*.app.png`, `*.diff.md`). The comparison is structural (headings, landmarks, classes, primary buttons, scroll, alt, font); the two images still need an eye check.

| Screen | Width | Route | Result |
|---|---|---|---|
| K01-home-D | 1440 | `/` | 3 issue(s) → `K01-home-D.diff.md` |
| K01-home-M | 390 | `/` | 3 issue(s) → `K01-home-M.diff.md` |
| K02-dashboard-D | 1440 | `/dashboard` | 2 issue(s) → `K02-dashboard-D.diff.md` |
| K02-dashboard-M | 390 | `/dashboard` | 2 issue(s) → `K02-dashboard-M.diff.md` |
| K02-dashboard-new-M | 390 | `/dashboard` | 2 issue(s) → `K02-dashboard-new-M.diff.md` |
| K02-dashboard-ops-D | 1440 | `/dashboard` | 2 issue(s) → `K02-dashboard-ops-D.diff.md` |
| K03-kyc-desk-D | 1440 | `/assoc/kyc/868654a2-3170-46ce-a755-cd7fefe5a24d` | 3 issue(s) → `K03-kyc-desk-D.diff.md` |
| K03-kyc-desk-M | 390 | `/assoc/kyc/868654a2-3170-46ce-a755-cd7fefe5a24d` | 3 issue(s) → `K03-kyc-desk-M.diff.md` |
| K04-article-D | 1440 | `/articles/c-600375` | 3 issue(s) → `K04-article-D.diff.md` |
| K04-article-M | 390 | `/articles/c-600375` | 3 issue(s) → `K04-article-M.diff.md` |
| K05-vets-D | 1440 | `/veterinarians` | 2 issue(s) → `K05-vets-D.diff.md` |
| K05-vets-M | 390 | `/veterinarians` | 2 issue(s) → `K05-vets-M.diff.md` |
| K06-listing-D | 1440 | `/animals-market/996e36ea-4f28-4b59-940a-0627fbfd8537` | 3 issue(s) → `K06-listing-D.diff.md` |
| K06-listing-M | 390 | `/animals-market/996e36ea-4f28-4b59-940a-0627fbfd8537` | 4 issue(s) → `K06-listing-M.diff.md` |
| K07-product-D | 1440 | `/shop/product` | 3 issue(s) → `K07-product-D.diff.md` |
| K07-product-M | 390 | `/shop/product` | 3 issue(s) → `K07-product-M.diff.md` |
| K08-login-D | 1440 | `/login` | 2 issue(s) → `K08-login-D.diff.md` |
| K08-login-M | 390 | `/login` | 2 issue(s) → `K08-login-M.diff.md` |
| K09-animal-D | 1440 | `/animals/77f27684-3d53-4369-8038-3170b9e121e3` | 2 issue(s) → `K09-animal-D.diff.md` |
| K09-animal-M | 390 | `/animals/77f27684-3d53-4369-8038-3170b9e121e3` | 4 issue(s) → `K09-animal-M.diff.md` |
| K10-animal-new-D | 1440 | `/animals/new` | 3 issue(s) → `K10-animal-new-D.diff.md` |
| K10-animal-new-M | 390 | `/animals/new` | 3 issue(s) → `K10-animal-new-M.diff.md` |
| K11-request-D | 1440 | `/requests/4b6acd6f-904e-4c5b-9824-4e3c8ef9426e` | 3 issue(s) → `K11-request-D.diff.md` |
| K11-request-M | 390 | `/requests/4b6acd6f-904e-4c5b-9824-4e3c8ef9426e` | 3 issue(s) → `K11-request-M.diff.md` |
| K12-vet-checkin-D | 1440 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-D.diff.md` |
| K12-vet-checkin-M | 390 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-M.diff.md` |
| K13-assoc-home-D | 1440 | `/assoc` | 1 issue(s) → `K13-assoc-home-D.diff.md` |
| K13-assoc-home-M | 390 | `/assoc` | 2 issue(s) → `K13-assoc-home-M.diff.md` |
| K14-market-listings-D | 1440 | `/market/listings` | 2 issue(s) → `K14-market-listings-D.diff.md` |
| K14-market-listings-M | 390 | `/market/listings` | 2 issue(s) → `K14-market-listings-M.diff.md` |
| K15-settings-D | 1440 | `/admin/settings` | 2 issue(s) → `K15-settings-D.diff.md` |
| K15-settings-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-M.diff.md` |
| K15-settings-edit-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-edit-M.diff.md` |
| K16-content-report-D | 1440 | `/content/reports/dcdf5307-c869-4d36-9e71-8d3afc5e80ce` | 3 issue(s) → `K16-content-report-D.diff.md` |
| K16-content-report-M | 390 | `/content/reports/dcdf5307-c869-4d36-9e71-8d3afc5e80ce` | 3 issue(s) → `K16-content-report-M.diff.md` |
| K17-listing-chat-D | 1440 | `/account/listings/b7bdd70b-69ed-46b7-9c72-7f1bcc37ca8d/requests` | 3 issue(s) → `K17-listing-chat-D.diff.md` |
| K17-listing-chat-M | 390 | `/account/listings/b7bdd70b-69ed-46b7-9c72-7f1bcc37ca8d/requests` | 3 issue(s) → `K17-listing-chat-M.diff.md` |
| K18-pedigree-doc-D | 1440 | `/documents/pedigree/1971c2a4-f798-430a-ab34-47c9eaa11676` | 3 issue(s) → `K18-pedigree-doc-D.diff.md` |
| K18-pedigree-doc-M | 390 | `/documents/pedigree/1971c2a4-f798-430a-ab34-47c9eaa11676` | 4 issue(s) → `K18-pedigree-doc-M.diff.md` |
| K19-genetics-samples-D | 1440 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-D.diff.md` |
| K19-genetics-samples-M | 390 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-M.diff.md` |

## Open REVIEW items (audit)

See `docs/qa/design-system/ds-audit.md` for the file lists.

- REVIEW · Status
- REVIEW · Components
- REVIEW · Key screens

## Gaps and decisions

Gaps: `docs/design-system/GAPS.md` (33 rows). Decisions of the fix pack: DEC-0234 to DEC-0282 in `DECISIONS.md`.
