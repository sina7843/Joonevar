# Design system v1.0.4 — final QA report

HEAD ef59d77 (branch `design-system-partials`)

## Commands run

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run check:ds` | no forbidden styles |
| `node tools/browser-tests.mjs` (isolated DB, production build) | 283/283, over several runs. The full run passed 279; the `genetics` file hung in its second test and was stopped, then its 4 tests passed twice in reruns; 1 profile-photo test was added later. After later changes, 19 affected files were rerun and passed. The full suite was not repeated on the last build |
| `node --test tests/db/*.test.ts` (79 files, throwaway Postgres 16) | 646/646 (backup-restore on the local Postgres) |
| `node --test tests/domain/*.test.ts` | 472/472 |
| `node --test tests/ui/*.test.ts` | 35/35 |
| `node --test tests/config/*.test.ts` | 20/20 |
| `node tools/qa-key-screens.mjs` (+ kept cross-flow DB for K11, K18) | 41 screens compared; K2, K11, K12 and K18 retaken after the last changes to them |
| `node docs/design-system/qa/ds-audit.mjs` | FAIL 0 · REVIEW 3 · OK 9 |

## Summary

- Audit: FAIL 0 · REVIEW 3 · OK 9. The REVIEW items stay open; this report does not close them.
- Fix-pack tracker (454 findings): FIXED 420 · DECIDED_NO 29 · WAITING_DECISION 5 · PARTIAL 0 · OPEN 0.
- Key screens: 41 references compared; 0 with no structural difference. The rest have listed differences in their `*.diff.md`.
- Stylesheets, tokens, fonts, brand files, the status keys and the icons match v1.0.4 (audit OK rows).
- **Waiting for the product owner:** `KOPS-027`, `KUSR-004`, `CMPA2-038`, `SHL-025`, `SHL-028` (DEC-0291). Nothing is built for them.
- **Not built on purpose:** the DECIDED_NO rows; each row note and DEC-0291 give the reason. Some were the implementer's technical choice, so the product owner may still ask for them.
- **Not closed by this report:** the REVIEW items of the audit and the structural differences listed per key screen below.

## Fix-pack themes

| Theme | FIXED | DECIDED_NO | WAITING_DECISION | PARTIAL | OPEN |
|---|---|---|---|---|---|
| T01 | 7 | 0 | 0 | 0 | 0 |
| T02 | 18 | 0 | 0 | 0 | 0 |
| T03 | 12 | 0 | 0 | 0 | 0 |
| T04 | 10 | 0 | 0 | 0 | 0 |
| T05 | 29 | 0 | 0 | 0 | 0 |
| T06 | 26 | 2 | 0 | 0 | 0 |
| T07 | 9 | 2 | 0 | 0 | 0 |
| T08 | 11 | 0 | 0 | 0 | 0 |
| T09 | 12 | 0 | 1 | 0 | 0 |
| T10 | 13 | 0 | 0 | 0 | 0 |
| T11 | 10 | 2 | 0 | 0 | 0 |
| T12 | 17 | 0 | 0 | 0 | 0 |
| T13 | 12 | 0 | 0 | 0 | 0 |
| T14 | 12 | 2 | 0 | 0 | 0 |
| T15 | 17 | 1 | 1 | 0 | 0 |
| T16 | 15 | 0 | 0 | 0 | 0 |
| T17 | 7 | 1 | 0 | 0 | 0 |
| T18 | 4 | 0 | 0 | 0 | 0 |
| T19 | 5 | 1 | 0 | 0 | 0 |
| T20 | 10 | 1 | 0 | 0 | 0 |
| T21 | 19 | 4 | 1 | 0 | 0 |
| T22 | 23 | 2 | 0 | 0 | 0 |
| T23 | 12 | 0 | 0 | 0 | 0 |
| T24 | 9 | 6 | 0 | 0 | 0 |
| T25 | 8 | 0 | 0 | 0 | 0 |
| T26 | 11 | 0 | 0 | 0 | 0 |
| T27 | 8 | 0 | 0 | 0 | 0 |
| T28 | 15 | 0 | 2 | 0 | 0 |
| T29 | 14 | 0 | 0 | 0 | 0 |
| T30 | 21 | 1 | 0 | 0 | 0 |
| T31 | 8 | 0 | 0 | 0 | 0 |
| T32 | 4 | 3 | 0 | 0 | 0 |
| T33 | 8 | 0 | 0 | 0 | 0 |
| T34 | 4 | 1 | 0 | 0 | 0 |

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
| K03-kyc-desk-D | 1440 | `/assoc/kyc/e300e75a-26c1-4ab0-bc4b-0588fec97349` | 3 issue(s) → `K03-kyc-desk-D.diff.md` |
| K03-kyc-desk-M | 390 | `/assoc/kyc/e300e75a-26c1-4ab0-bc4b-0588fec97349` | 3 issue(s) → `K03-kyc-desk-M.diff.md` |
| K04-article-D | 1440 | `/articles/c-600375` | 3 issue(s) → `K04-article-D.diff.md` |
| K04-article-M | 390 | `/articles/c-600375` | 3 issue(s) → `K04-article-M.diff.md` |
| K05-vets-D | 1440 | `/veterinarians` | 2 issue(s) → `K05-vets-D.diff.md` |
| K05-vets-M | 390 | `/veterinarians` | 2 issue(s) → `K05-vets-M.diff.md` |
| K06-listing-D | 1440 | `/animals-market/90548296-262e-4adc-8db0-51db2392360c` | 3 issue(s) → `K06-listing-D.diff.md` |
| K06-listing-M | 390 | `/animals-market/90548296-262e-4adc-8db0-51db2392360c` | 4 issue(s) → `K06-listing-M.diff.md` |
| K07-product-D | 1440 | `/shop/product` | 3 issue(s) → `K07-product-D.diff.md` |
| K07-product-M | 390 | `/shop/product` | 3 issue(s) → `K07-product-M.diff.md` |
| K08-login-D | 1440 | `/login` | 2 issue(s) → `K08-login-D.diff.md` |
| K08-login-M | 390 | `/login` | 2 issue(s) → `K08-login-M.diff.md` |
| K09-animal-D | 1440 | `/animals/cd6f888f-3cba-41d6-954b-4139c7a37b21` | 2 issue(s) → `K09-animal-D.diff.md` |
| K09-animal-M | 390 | `/animals/cd6f888f-3cba-41d6-954b-4139c7a37b21` | 4 issue(s) → `K09-animal-M.diff.md` |
| K10-animal-new-D | 1440 | `/animals/new` | 3 issue(s) → `K10-animal-new-D.diff.md` |
| K10-animal-new-M | 390 | `/animals/new` | 3 issue(s) → `K10-animal-new-M.diff.md` |
| K11-request-D | 1440 | `/requests/3584643d-81e3-454b-8432-62150eecb890` | 3 issue(s) → `K11-request-D.diff.md` |
| K11-request-M | 390 | `/requests/3584643d-81e3-454b-8432-62150eecb890` | 3 issue(s) → `K11-request-M.diff.md` |
| K12-vet-checkin-D | 1440 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-D.diff.md` |
| K12-vet-checkin-M | 390 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-M.diff.md` |
| K13-assoc-home-D | 1440 | `/assoc` | 1 issue(s) → `K13-assoc-home-D.diff.md` |
| K13-assoc-home-M | 390 | `/assoc` | 2 issue(s) → `K13-assoc-home-M.diff.md` |
| K14-market-listings-D | 1440 | `/market/listings` | 2 issue(s) → `K14-market-listings-D.diff.md` |
| K14-market-listings-M | 390 | `/market/listings` | 2 issue(s) → `K14-market-listings-M.diff.md` |
| K15-settings-D | 1440 | `/admin/settings` | 2 issue(s) → `K15-settings-D.diff.md` |
| K15-settings-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-M.diff.md` |
| K15-settings-edit-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-edit-M.diff.md` |
| K16-content-report-D | 1440 | `/content/reports/3158beeb-8dfd-4411-954e-bae01afa8834` | 3 issue(s) → `K16-content-report-D.diff.md` |
| K16-content-report-M | 390 | `/content/reports/3158beeb-8dfd-4411-954e-bae01afa8834` | 3 issue(s) → `K16-content-report-M.diff.md` |
| K17-listing-chat-D | 1440 | `/account/listings/1eb948f5-5fbd-49cf-a50c-4388809c40fd/requests` | 3 issue(s) → `K17-listing-chat-D.diff.md` |
| K17-listing-chat-M | 390 | `/account/listings/1eb948f5-5fbd-49cf-a50c-4388809c40fd/requests` | 3 issue(s) → `K17-listing-chat-M.diff.md` |
| K18-pedigree-doc-D | 1440 | `/documents/pedigree/3f83849f-2119-49a2-a8ea-1ee89cfa516b` | 1 issue(s) → `K18-pedigree-doc-D.diff.md` |
| K18-pedigree-doc-M | 390 | `/documents/pedigree/3f83849f-2119-49a2-a8ea-1ee89cfa516b` | 3 issue(s) → `K18-pedigree-doc-M.diff.md` |
| K19-genetics-samples-D | 1440 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-D.diff.md` |
| K19-genetics-samples-M | 390 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-M.diff.md` |

## Open REVIEW items (audit)

See `docs/qa/design-system/ds-audit.md` for the file lists.

- REVIEW · Status
- REVIEW · Components
- REVIEW · Key screens

## Gaps and decisions

Gaps: `docs/design-system/GAPS.md` (35 rows). Decisions of the fix pack: DEC-0234 to DEC-0291 in `DECISIONS.md`.
