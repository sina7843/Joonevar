# Design system v1.0.4 — final QA report

HEAD 7dfee0c (branch `design-system-v1`)

## Commands run

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run check:ds` | no forbidden styles |
| `node tools/browser-tests.mjs` (isolated DB, production build) | 281 tests at 0ea2e6c: 280 pass, 1 fail (unnamed file input) → fixed in 7dfee0c; the four affected files rerun at 7dfee0c: 14/14 pass |
| targeted `node --test` DB/domain suites per change | domain 464/464; DB: advertising (PENDING payment), genetics, vet-directory, commerce-catalog, commerce-trust: all pass |
| `node tools/qa-key-screens.mjs` (+ kept cross-flow DB for K11, K18) | 41 references at 0ea2e6c (K11, K18 at 7dfee0c from the cross-flow DB) |
| `node docs/design-system/qa/ds-audit.mjs` | FAIL 0 · REVIEW 3 · OK 9 |

## Summary

- Audit: FAIL 0 · REVIEW 3 · OK 9. The REVIEW items stay open; this report does not close them.
- Fix-pack tracker (454 findings): FIXED 275 · PARTIAL 118 · OPEN 60 · DECIDED_NO 1.
- Key screens: 41 references compared; 0 with no structural difference. The rest have listed differences in their `*.diff.md`.
- Stylesheets, tokens, fonts, brand files, the status keys and the icons match v1.0.4 (audit OK rows).
- **Not done:** the OPEN and PARTIAL rows are real remaining work. Most of them sit in the owner's uncommitted pages (dashboard, `/payments`, `/requests`, `/account/orders`, admin audit/roles/centres/communities, market commission/orders) or need a product decision (see Gaps). The design-system work is therefore not complete, even with the audit at 0 FAIL.

## Fix-pack themes

| Theme | FIXED | PARTIAL | OPEN | DECIDED_NO |
|---|---|---|---|---|
| T01 | 7 | 0 | 0 | 0 |
| T02 | 18 | 0 | 0 | 0 |
| T03 | 12 | 0 | 0 | 0 |
| T04 | 9 | 1 | 0 | 0 |
| T05 | 29 | 0 | 0 | 0 |
| T06 | 23 | 5 | 0 | 0 |
| T07 | 9 | 2 | 0 | 0 |
| T08 | 9 | 2 | 0 | 0 |
| T09 | 11 | 2 | 0 | 0 |
| T10 | 7 | 6 | 0 | 0 |
| T11 | 6 | 5 | 1 | 0 |
| T12 | 13 | 4 | 0 | 0 |
| T13 | 4 | 5 | 3 | 0 |
| T14 | 6 | 6 | 1 | 1 |
| T15 | 4 | 3 | 12 | 0 |
| T16 | 7 | 5 | 3 | 0 |
| T17 | 4 | 2 | 2 | 0 |
| T18 | 0 | 4 | 0 | 0 |
| T19 | 5 | 1 | 0 | 0 |
| T20 | 7 | 4 | 0 | 0 |
| T21 | 14 | 7 | 3 | 0 |
| T22 | 14 | 9 | 2 | 0 |
| T23 | 5 | 7 | 0 | 0 |
| T24 | 6 | 4 | 5 | 0 |
| T25 | 4 | 4 | 0 | 0 |
| T26 | 7 | 4 | 0 | 0 |
| T27 | 5 | 3 | 0 | 0 |
| T28 | 8 | 3 | 6 | 0 |
| T29 | 5 | 6 | 3 | 0 |
| T30 | 5 | 4 | 13 | 0 |
| T31 | 5 | 3 | 0 | 0 |
| T32 | 3 | 4 | 0 | 0 |
| T33 | 1 | 2 | 5 | 0 |
| T34 | 3 | 1 | 1 | 0 |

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
| K03-kyc-desk-D | 1440 | `/assoc/kyc/2579bdf9-078c-4424-9088-395f513ffe9c` | 3 issue(s) → `K03-kyc-desk-D.diff.md` |
| K03-kyc-desk-M | 390 | `/assoc/kyc/2579bdf9-078c-4424-9088-395f513ffe9c` | 3 issue(s) → `K03-kyc-desk-M.diff.md` |
| K04-article-D | 1440 | `/articles/c-600375` | 3 issue(s) → `K04-article-D.diff.md` |
| K04-article-M | 390 | `/articles/c-600375` | 3 issue(s) → `K04-article-M.diff.md` |
| K05-vets-D | 1440 | `/veterinarians` | 2 issue(s) → `K05-vets-D.diff.md` |
| K05-vets-M | 390 | `/veterinarians` | 2 issue(s) → `K05-vets-M.diff.md` |
| K06-listing-D | 1440 | `/animals-market/9442e026-5b40-4936-8d65-2b5bb43819f7` | 3 issue(s) → `K06-listing-D.diff.md` |
| K06-listing-M | 390 | `/animals-market/9442e026-5b40-4936-8d65-2b5bb43819f7` | 4 issue(s) → `K06-listing-M.diff.md` |
| K07-product-D | 1440 | `/shop/product` | 3 issue(s) → `K07-product-D.diff.md` |
| K07-product-M | 390 | `/shop/product` | 3 issue(s) → `K07-product-M.diff.md` |
| K08-login-D | 1440 | `/login` | 2 issue(s) → `K08-login-D.diff.md` |
| K08-login-M | 390 | `/login` | 2 issue(s) → `K08-login-M.diff.md` |
| K09-animal-D | 1440 | `/animals/aedae315-5534-46a1-b0ac-414f847e94f7` | 2 issue(s) → `K09-animal-D.diff.md` |
| K09-animal-M | 390 | `/animals/aedae315-5534-46a1-b0ac-414f847e94f7` | 4 issue(s) → `K09-animal-M.diff.md` |
| K10-animal-new-D | 1440 | `/animals/new` | 3 issue(s) → `K10-animal-new-D.diff.md` |
| K10-animal-new-M | 390 | `/animals/new` | 3 issue(s) → `K10-animal-new-M.diff.md` |
| K11-request-D | 1440 | `/requests/7824fd4f-3fab-461f-b897-67c7e512c8f5` | 3 issue(s) → `K11-request-D.diff.md` |
| K11-request-M | 390 | `/requests/7824fd4f-3fab-461f-b897-67c7e512c8f5` | 3 issue(s) → `K11-request-M.diff.md` |
| K12-vet-checkin-D | 1440 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-D.diff.md` |
| K12-vet-checkin-M | 390 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-M.diff.md` |
| K13-assoc-home-D | 1440 | `/assoc` | 1 issue(s) → `K13-assoc-home-D.diff.md` |
| K13-assoc-home-M | 390 | `/assoc` | 2 issue(s) → `K13-assoc-home-M.diff.md` |
| K14-market-listings-D | 1440 | `/market/listings` | 2 issue(s) → `K14-market-listings-D.diff.md` |
| K14-market-listings-M | 390 | `/market/listings` | 2 issue(s) → `K14-market-listings-M.diff.md` |
| K15-settings-D | 1440 | `/admin/settings` | 2 issue(s) → `K15-settings-D.diff.md` |
| K15-settings-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-M.diff.md` |
| K15-settings-edit-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-edit-M.diff.md` |
| K16-content-report-D | 1440 | `/content/reports/b20911c9-ddb3-4487-bf44-78bfc7124c65` | 3 issue(s) → `K16-content-report-D.diff.md` |
| K16-content-report-M | 390 | `/content/reports/b20911c9-ddb3-4487-bf44-78bfc7124c65` | 3 issue(s) → `K16-content-report-M.diff.md` |
| K17-listing-chat-D | 1440 | `/account/listings/8cdc2f3b-6d88-42d1-a6f7-c12a7615d68b/requests` | 3 issue(s) → `K17-listing-chat-D.diff.md` |
| K17-listing-chat-M | 390 | `/account/listings/8cdc2f3b-6d88-42d1-a6f7-c12a7615d68b/requests` | 3 issue(s) → `K17-listing-chat-M.diff.md` |
| K18-pedigree-doc-D | 1440 | `/documents/pedigree/9b8474a5-533f-442e-9ccc-a1aab8a349fc` | 3 issue(s) → `K18-pedigree-doc-D.diff.md` |
| K18-pedigree-doc-M | 390 | `/documents/pedigree/9b8474a5-533f-442e-9ccc-a1aab8a349fc` | 4 issue(s) → `K18-pedigree-doc-M.diff.md` |
| K19-genetics-samples-D | 1440 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-D.diff.md` |
| K19-genetics-samples-M | 390 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-M.diff.md` |

## Open REVIEW items (audit)

See `docs/qa/design-system/ds-audit.md` for the file lists.

- REVIEW · Status
- REVIEW · Components
- REVIEW · Key screens

## Gaps and decisions

Gaps: `docs/design-system/GAPS.md` (29 rows). Decisions of the fix pack: DEC-0234 to DEC-0261 in `DECISIONS.md`. Owner WIP left untouched and uncommitted: dashboard, `(list)` route moves with `loading.tsx`, `/payments`, `/requests`, `/account/orders`, admin audit/roles/communities/centres, market commission/orders.
