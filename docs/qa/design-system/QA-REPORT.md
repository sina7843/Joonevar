# Design system v1.0.4 — final QA report

HEAD c636e86 (branch `design-system-v1`)

## Commands run

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run check:ds` | no forbidden styles |
| `node tools/browser-tests.mjs` (isolated DB, production build) | 281/281 (279 in the full run at f3b791f; the 2 failures were the permit test counting the new header link, fixed in c636e86 and rerun 3/3) |
| `node --test tests/db/*.test.ts` (78 files, throwaway Postgres 16) | 641/641. Three files (startup, taxonomy, registration-sheet) stopped in the parallel run because Node ran out of memory, and passed when rerun; backup-restore needs the `hamzist-db` container and was run there (2/2) |
| `node --test tests/domain/*.test.ts` | 467/467 |
| `node --test tests/ui/*.test.ts` | 34/34 |
| `node --test tests/config/*.test.ts` | 19/20. The failing test reads `prompts/prompt-manifest.json`, which commit `74f75a8` removed; not changed here |
| `node tools/qa-key-screens.mjs` (+ kept cross-flow DB for K11, K18) | 41 comparisons on the build of f3b791f; issue counts per screen unchanged from the previous evidence |
| `node docs/design-system/qa/ds-audit.mjs` | FAIL 0 · REVIEW 3 · OK 9 |

## Summary

- Audit: FAIL 0 · REVIEW 3 · OK 9. The REVIEW items stay open; this report does not close them.
- Fix-pack tracker (454 findings): FIXED 338 · PARTIAL 88 · OPEN 26 · DECIDED_NO 2.
- Key screens: 41 references compared; 0 with no structural difference. The rest have listed differences in their `*.diff.md`.
- Stylesheets, tokens, fonts, brand files, the status keys and the icons match v1.0.4 (audit OK rows).
- **Not done:** the OPEN and PARTIAL rows are real remaining work. About 25 sit in the owner's uncommitted pages (dashboard, `/payments`, `/requests`, `/account/orders`, admin audit/roles/centres/communities, market commission/orders); most of the others need new data or a product decision (see Gaps). The design-system work is therefore not complete, even with the audit at 0 FAIL.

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
| T08 | 10 | 1 | 0 | 0 |
| T09 | 12 | 1 | 0 | 0 |
| T10 | 10 | 3 | 0 | 0 |
| T11 | 9 | 3 | 0 | 0 |
| T12 | 15 | 2 | 0 | 0 |
| T13 | 9 | 3 | 0 | 0 |
| T14 | 7 | 5 | 0 | 2 |
| T15 | 4 | 3 | 12 | 0 |
| T16 | 11 | 3 | 1 | 0 |
| T17 | 6 | 2 | 0 | 0 |
| T18 | 4 | 0 | 0 | 0 |
| T19 | 5 | 1 | 0 | 0 |
| T20 | 8 | 3 | 0 | 0 |
| T21 | 16 | 8 | 0 | 0 |
| T22 | 16 | 9 | 0 | 0 |
| T23 | 5 | 7 | 0 | 0 |
| T24 | 7 | 5 | 3 | 0 |
| T25 | 4 | 4 | 0 | 0 |
| T26 | 8 | 3 | 0 | 0 |
| T27 | 6 | 2 | 0 | 0 |
| T28 | 15 | 1 | 1 | 0 |
| T29 | 10 | 4 | 0 | 0 |
| T30 | 12 | 5 | 5 | 0 |
| T31 | 8 | 0 | 0 | 0 |
| T32 | 3 | 4 | 0 | 0 |
| T33 | 4 | 0 | 4 | 0 |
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
| K03-kyc-desk-D | 1440 | `/assoc/kyc/efffc279-a481-49c9-9ae2-4b213a251ffb` | 3 issue(s) → `K03-kyc-desk-D.diff.md` |
| K03-kyc-desk-M | 390 | `/assoc/kyc/efffc279-a481-49c9-9ae2-4b213a251ffb` | 3 issue(s) → `K03-kyc-desk-M.diff.md` |
| K04-article-D | 1440 | `/articles/c-600375` | 3 issue(s) → `K04-article-D.diff.md` |
| K04-article-M | 390 | `/articles/c-600375` | 3 issue(s) → `K04-article-M.diff.md` |
| K05-vets-D | 1440 | `/veterinarians` | 2 issue(s) → `K05-vets-D.diff.md` |
| K05-vets-M | 390 | `/veterinarians` | 2 issue(s) → `K05-vets-M.diff.md` |
| K06-listing-D | 1440 | `/animals-market/fcfd8284-c505-4e56-8ea4-ddf18dc9966c` | 3 issue(s) → `K06-listing-D.diff.md` |
| K06-listing-M | 390 | `/animals-market/fcfd8284-c505-4e56-8ea4-ddf18dc9966c` | 4 issue(s) → `K06-listing-M.diff.md` |
| K07-product-D | 1440 | `/shop/product` | 3 issue(s) → `K07-product-D.diff.md` |
| K07-product-M | 390 | `/shop/product` | 3 issue(s) → `K07-product-M.diff.md` |
| K08-login-D | 1440 | `/login` | 2 issue(s) → `K08-login-D.diff.md` |
| K08-login-M | 390 | `/login` | 2 issue(s) → `K08-login-M.diff.md` |
| K09-animal-D | 1440 | `/animals/f3fa5204-5b68-4fd4-a2e2-59aedd829f2c` | 2 issue(s) → `K09-animal-D.diff.md` |
| K09-animal-M | 390 | `/animals/f3fa5204-5b68-4fd4-a2e2-59aedd829f2c` | 4 issue(s) → `K09-animal-M.diff.md` |
| K10-animal-new-D | 1440 | `/animals/new` | 3 issue(s) → `K10-animal-new-D.diff.md` |
| K10-animal-new-M | 390 | `/animals/new` | 3 issue(s) → `K10-animal-new-M.diff.md` |
| K11-request-D | 1440 | `/requests/641b53d4-3a13-4977-b91e-9a44f18dd790` | 3 issue(s) → `K11-request-D.diff.md` |
| K11-request-M | 390 | `/requests/641b53d4-3a13-4977-b91e-9a44f18dd790` | 3 issue(s) → `K11-request-M.diff.md` |
| K12-vet-checkin-D | 1440 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-D.diff.md` |
| K12-vet-checkin-M | 390 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-M.diff.md` |
| K13-assoc-home-D | 1440 | `/assoc` | 1 issue(s) → `K13-assoc-home-D.diff.md` |
| K13-assoc-home-M | 390 | `/assoc` | 2 issue(s) → `K13-assoc-home-M.diff.md` |
| K14-market-listings-D | 1440 | `/market/listings` | 2 issue(s) → `K14-market-listings-D.diff.md` |
| K14-market-listings-M | 390 | `/market/listings` | 2 issue(s) → `K14-market-listings-M.diff.md` |
| K15-settings-D | 1440 | `/admin/settings` | 2 issue(s) → `K15-settings-D.diff.md` |
| K15-settings-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-M.diff.md` |
| K15-settings-edit-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-edit-M.diff.md` |
| K16-content-report-D | 1440 | `/content/reports/0b0746f3-1678-434d-b364-62834bea5b3c` | 3 issue(s) → `K16-content-report-D.diff.md` |
| K16-content-report-M | 390 | `/content/reports/0b0746f3-1678-434d-b364-62834bea5b3c` | 3 issue(s) → `K16-content-report-M.diff.md` |
| K17-listing-chat-D | 1440 | `/account/listings/258f40b4-21c5-4ea2-b8ef-5f26e396ebfd/requests` | 3 issue(s) → `K17-listing-chat-D.diff.md` |
| K17-listing-chat-M | 390 | `/account/listings/258f40b4-21c5-4ea2-b8ef-5f26e396ebfd/requests` | 3 issue(s) → `K17-listing-chat-M.diff.md` |
| K18-pedigree-doc-D | 1440 | `/documents/pedigree/cfcb68a2-977d-4575-987b-e0ac4b81eeba` | 3 issue(s) → `K18-pedigree-doc-D.diff.md` |
| K18-pedigree-doc-M | 390 | `/documents/pedigree/cfcb68a2-977d-4575-987b-e0ac4b81eeba` | 4 issue(s) → `K18-pedigree-doc-M.diff.md` |
| K19-genetics-samples-D | 1440 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-D.diff.md` |
| K19-genetics-samples-M | 390 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-M.diff.md` |

## Open REVIEW items (audit)

See `docs/qa/design-system/ds-audit.md` for the file lists.

- REVIEW · Status
- REVIEW · Components
- REVIEW · Key screens

## Gaps and decisions

Gaps: `docs/design-system/GAPS.md` (32 rows). Decisions of the fix pack: DEC-0234 to DEC-0278 in `DECISIONS.md`. Owner WIP left untouched and uncommitted: dashboard, `(list)` route moves with `loading.tsx`, `/payments`, `/requests`, `/account/orders`, admin audit/roles/communities/centres, market commission/orders.
