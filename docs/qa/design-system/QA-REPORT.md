# Design system v1.0.4 — final QA report

HEAD 6aa93cb (branch `design-system-v1`)

## Commands run

| Command | Result |
|---|---|
| `npx tsc --noEmit -p .` | clean |
| `npm run check:ds` | no forbidden styles |
| `node tools/browser-tests.mjs` (isolated DB, production build) | 281 tests · 281 pass · 0 fail (HEAD 6aa93cb) |
| targeted `node --test` DB/domain suites per change | advertising (PENDING payment), genetics, vet-directory, commerce-catalog, commerce-trust, countdown: all pass |
| `node tools/qa-key-screens.mjs` (+ kept cross-flow DB for K11, K18) | 41 references at 8a0615d (K11, K18 from the cross-flow DB); see Key screens |
| `node docs/design-system/qa/ds-audit.mjs` | FAIL 0 · REVIEW 3 · OK 9 |

## Summary

- Audit: FAIL 0 · REVIEW 3 · OK 9. The REVIEW items stay open; this report does not close them.
- Fix-pack tracker (454 findings): FIXED 248 · PARTIAL 82 · OPEN 123 · DECIDED_NO 1.
- Key screens: 41 references compared; 0 with no structural difference. The rest have listed differences in their `*.diff.md`.
- Stylesheets, tokens, fonts, brand files, the status keys and the icons match v1.0.4 (audit OK rows).
- **Not done:** the OPEN and PARTIAL rows are real remaining work. Most of them sit in the owner's uncommitted pages (dashboard, `/payments`, `/requests`, `/account/orders`, admin audit/roles/centres/communities, market commission/orders) or need a product decision (see Gaps). The design-system work is therefore not complete, even with the audit at 0 FAIL.

## Fix-pack themes

| Theme | FIXED | PARTIAL | OPEN | DECIDED_NO |
|---|---|---|---|---|
| T01 | 7 | 0 | 0 | 0 |
| T02 | 18 | 0 | 0 | 0 |
| T03 | 12 | 0 | 0 | 0 |
| T04 | 9 | 0 | 1 | 0 |
| T05 | 29 | 0 | 0 | 0 |
| T06 | 23 | 5 | 0 | 0 |
| T07 | 9 | 2 | 0 | 0 |
| T08 | 9 | 2 | 0 | 0 |
| T09 | 11 | 2 | 0 | 0 |
| T10 | 7 | 6 | 0 | 0 |
| T11 | 6 | 3 | 3 | 0 |
| T12 | 11 | 5 | 1 | 0 |
| T13 | 4 | 4 | 4 | 0 |
| T14 | 6 | 4 | 3 | 1 |
| T15 | 4 | 3 | 12 | 0 |
| T16 | 5 | 5 | 5 | 0 |
| T17 | 1 | 1 | 6 | 0 |
| T18 | 0 | 4 | 0 | 0 |
| T19 | 5 | 1 | 0 | 0 |
| T20 | 7 | 3 | 1 | 0 |
| T21 | 10 | 4 | 10 | 0 |
| T22 | 7 | 2 | 16 | 0 |
| T23 | 1 | 2 | 9 | 0 |
| T24 | 6 | 4 | 5 | 0 |
| T25 | 4 | 3 | 1 | 0 |
| T26 | 6 | 4 | 1 | 0 |
| T27 | 4 | 2 | 2 | 0 |
| T28 | 7 | 3 | 7 | 0 |
| T29 | 5 | 3 | 6 | 0 |
| T30 | 5 | 3 | 14 | 0 |
| T31 | 3 | 1 | 4 | 0 |
| T32 | 3 | 0 | 4 | 0 |
| T33 | 1 | 0 | 7 | 0 |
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
| K03-kyc-desk-D | 1440 | `/assoc/kyc/0acb1ef6-af61-4516-a049-c6405f74529d` | 3 issue(s) → `K03-kyc-desk-D.diff.md` |
| K03-kyc-desk-M | 390 | `/assoc/kyc/0acb1ef6-af61-4516-a049-c6405f74529d` | 3 issue(s) → `K03-kyc-desk-M.diff.md` |
| K04-article-D | 1440 | `/articles/c-600375` | 3 issue(s) → `K04-article-D.diff.md` |
| K04-article-M | 390 | `/articles/c-600375` | 3 issue(s) → `K04-article-M.diff.md` |
| K05-vets-D | 1440 | `/veterinarians` | 2 issue(s) → `K05-vets-D.diff.md` |
| K05-vets-M | 390 | `/veterinarians` | 2 issue(s) → `K05-vets-M.diff.md` |
| K06-listing-D | 1440 | `/animals-market/38bc45ff-64bd-4e9a-a43c-12ff5d03d3a4` | 3 issue(s) → `K06-listing-D.diff.md` |
| K06-listing-M | 390 | `/animals-market/38bc45ff-64bd-4e9a-a43c-12ff5d03d3a4` | 4 issue(s) → `K06-listing-M.diff.md` |
| K07-product-D | 1440 | `/shop/product` | 3 issue(s) → `K07-product-D.diff.md` |
| K07-product-M | 390 | `/shop/product` | 3 issue(s) → `K07-product-M.diff.md` |
| K08-login-D | 1440 | `/login` | 2 issue(s) → `K08-login-D.diff.md` |
| K08-login-M | 390 | `/login` | 2 issue(s) → `K08-login-M.diff.md` |
| K09-animal-D | 1440 | `/animals/dd068aa3-e396-48ad-b8f9-40409923ba6c` | 2 issue(s) → `K09-animal-D.diff.md` |
| K09-animal-M | 390 | `/animals/dd068aa3-e396-48ad-b8f9-40409923ba6c` | 4 issue(s) → `K09-animal-M.diff.md` |
| K10-animal-new-D | 1440 | `/animals/new` | 3 issue(s) → `K10-animal-new-D.diff.md` |
| K10-animal-new-M | 390 | `/animals/new` | 3 issue(s) → `K10-animal-new-M.diff.md` |
| K11-request-D | 1440 | `/requests/b6eb679d-331a-43dd-844f-6a384a401d6a` | 3 issue(s) → `K11-request-D.diff.md` |
| K11-request-M | 390 | `/requests/b6eb679d-331a-43dd-844f-6a384a401d6a` | 3 issue(s) → `K11-request-M.diff.md` |
| K12-vet-checkin-D | 1440 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-D.diff.md` |
| K12-vet-checkin-M | 390 | `/vet/check-in` | 3 issue(s) → `K12-vet-checkin-M.diff.md` |
| K13-assoc-home-D | 1440 | `/assoc` | 1 issue(s) → `K13-assoc-home-D.diff.md` |
| K13-assoc-home-M | 390 | `/assoc` | 2 issue(s) → `K13-assoc-home-M.diff.md` |
| K14-market-listings-D | 1440 | `/market/listings` | 2 issue(s) → `K14-market-listings-D.diff.md` |
| K14-market-listings-M | 390 | `/market/listings` | 2 issue(s) → `K14-market-listings-M.diff.md` |
| K15-settings-D | 1440 | `/admin/settings` | 2 issue(s) → `K15-settings-D.diff.md` |
| K15-settings-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-M.diff.md` |
| K15-settings-edit-M | 390 | `/admin/settings` | 3 issue(s) → `K15-settings-edit-M.diff.md` |
| K16-content-report-D | 1440 | `/content/reports/0c1eaded-cc8d-4d1c-ae7d-f3c12aeceb35` | 3 issue(s) → `K16-content-report-D.diff.md` |
| K16-content-report-M | 390 | `/content/reports/0c1eaded-cc8d-4d1c-ae7d-f3c12aeceb35` | 3 issue(s) → `K16-content-report-M.diff.md` |
| K17-listing-chat-D | 1440 | `/account/listings/d9de569a-40e0-4e2c-92b8-7f596ef26bde/requests` | 3 issue(s) → `K17-listing-chat-D.diff.md` |
| K17-listing-chat-M | 390 | `/account/listings/d9de569a-40e0-4e2c-92b8-7f596ef26bde/requests` | 3 issue(s) → `K17-listing-chat-M.diff.md` |
| K18-pedigree-doc-D | 1440 | `/documents/pedigree/eb88cad7-9987-43e8-9c1a-91d528719998` | 3 issue(s) → `K18-pedigree-doc-D.diff.md` |
| K18-pedigree-doc-M | 390 | `/documents/pedigree/eb88cad7-9987-43e8-9c1a-91d528719998` | 4 issue(s) → `K18-pedigree-doc-M.diff.md` |
| K19-genetics-samples-D | 1440 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-D.diff.md` |
| K19-genetics-samples-M | 390 | `/genetics/samples` | 2 issue(s) → `K19-genetics-samples-M.diff.md` |

## Open REVIEW items (audit)

See `docs/qa/design-system/ds-audit.md` for the file lists.

- REVIEW · Status
- REVIEW · Components
- REVIEW · Key screens

## Gaps and decisions

Gaps: `docs/design-system/GAPS.md` (28 rows). Decisions of the fix pack: DEC-0234 to DEC-0260 in `DECISIONS.md`. Owner WIP left untouched and uncommitted: dashboard, `(list)` route moves with `loading.tsx`, `/payments`, `/requests`, `/account/orders`, admin audit/roles/communities/centres, market commission/orders.
