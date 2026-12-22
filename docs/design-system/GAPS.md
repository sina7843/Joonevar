# Design system gaps

Where the system lacks something, the closest existing part is used and the gap is logged here (CLAUDE-CODE-DESIGN-SYSTEM-RULES §4).

| # | What | Where | Used instead | DEC |
|---|---|---|---|---|
| 1 | Trust badge in SiteFooter (phone and hours now shown from `contact.phone` / `contact.hours_fa` when an operator sets them; the contact-form row always) | `src/public/site-shell.tsx` | Badge omitted: no issuer or badge image exists in the data, and inventing one is forbidden (CLAUDE.md). | DEC-0226 |
| 2 | Waiting / overdue counts in the OpsShell sidebar | `src/ui/shell.tsx` | Resolved for the association and genetics environments (T07, DEC-0241); other environments still show no pill (their queues give no count per nav item). | DEC-0226, DEC-0241 |
| 3 | PublicShell top-bar search field (desktop) | `src/ui/shell.tsx` | Not shown; the app has no signed-in record search endpoint yet. | DEC-0226 |
| 4 | Module states without a dictionary key (or whose key's label is wrong in context) | marked `// GAPS #4` at each caller | Own tone + label kept: request CHECKED_IN/COMPLETED, referral CONSUMED, mating date CONFLICTED/CONFIRMED, allocation PENDING_BOTH_OWNERS, batch AWAITING_ISSUANCE/BLOCKED, genetics appeal ANSWERED, pregnancy UNVERIFIED, puppy WITHDRAWN, sample INVALID/INSUFFICIENT/DAMAGED/LOST, handover SELLER_ENTERED/REFUSED/ON_HOLD, refund MANUAL_REQUIRED, settlement RECONCILED, discount ENDED, finder report decided, finder sanction live/ended, flow switches, club membership INELIGIBLE, finder COORDINATING/MATCH_SELECTED/MATING_COMPLETED/MATING_NOT_COMPLETED, ownership UNOWNED/OWNED/CLAIMED, held event, content visibility VISIBLE/NOT_PUBLIC/ARCHIVED. Everything else uses `StatusBadge status=` (DEC-0233). | DEC-0226, DEC-0233 |
| 5 | «پشتیبانی، شنبه تا چهارشنبه، ۹ تا ۱۷» in the contact menu item | `src/public/sections.ts` | Neutral description «پشتیبانی و پاسخ به پرسش‌ها» (hours are not a known fact). | DEC-0226 |
| 6 | People avatars (10 photos) | account menu, sidebar user box, applicant rows | Initial on `bg-brand-subtle` (`.hz-avatar`); `profiles` has no image column. | DEC-0227 |
| 7 | Club post image never public | club posts | Product gap: club-post publish leaves `publishAt` empty, so the public image reader refuses it. Not changed (behaviour). | DEC-0227 |
| 8 | Listing statuses reserved / sold / expired, expired centre licence | demo data | Not seedable through services (system-set states); demo rows are published. | DEC-0227 |
| 9 | OTP as six boxes (DS *OtpField*) | `/login` | One LTR code input (autofill `one-time-code`, browser tests fill one field). | DEC-0226 |
| 10 | Audit row person name and readable subject | `/admin/audit` | Role + target type/id; long values clamped to two lines with the full text in `title` (no client toggle). Audit rows store only an account id. | DEC-0228 |
| 11 | ActionOwner labels for marketplace roles | `/market/*` queues | Team names: ناظر آگهی، داور بازار، مالی بازار، پشتیبانی بازار، بررسی فروشندگان، بررسی کاتالوگ، ناظر جفت‌یابی. Confirmed by the product owner (2026-10-06). | DEC-0228, DEC-0230 |
| 12 | Case age on handovers, trust questions, reviews | `/market/handovers`, `/market/trust` | No age column: their queries return no submission time. | DEC-0228 |
| 13 | «بدون دانلود» note on seller documents | `/market/sellers` | Omitted: `/api/files` may serve a download, so the note would be untrue. | DEC-0228 |
| 14 | Raw status codes on promotion rules, review status | `/market/promotions`, `/market/trust` | **Closed:** dictionary badges; the raw value moved to `data-status` for tests. `/market/settings` shows setting values, not statuses. | DEC-0228, DEC-0233 |
| 15 | Cart line form (quantity input + remove) | `/shop/cart` | Existing forms placed in the CartRow quantity slot. | DEC-0229 |
| 16 | RadioCard as links (delivery method, vet path) | `/shop/cart`, `/account/vet-profile` | `.hz-option` links with `aria-current`. | DEC-0229 |
| 17 | Sub-navigation for the mating-finder account area | `/account/mating-finder/*` | Scrolling chips. | DEC-0229 |
| 18 | PlaceMap «list + map» with numbered pins | `/centers`, `/veterinarians` | Existing map embed kept; a tile provider is not chosen (DEC-0235, CMPB-123). | DEC-0235 |
| 19 | Reason optional for «تأیید» (DecisionDesk) | vet, suggestion, claim, moderation desks | Reason stays required for every outcome: the services reject an empty reason, and relaxing that is a behaviour change. | DEC-0236 |
| 20 | ReasonField internal note (`.hz-reason__add`) | all desks | Not shown: no column stores an internal note. | DEC-0236 |
| 21 | Case code, assignee («مسئول»), «تخصیص به دیگری», «واگذاری به…» | DeskHead, CaseQueue, BulkActionBar | Not built: no assignment model (product owner, DEC-0235). | DEC-0235, DEC-0236 |
| 22 | Late / overdue colour on case age | DeskHead, queues | Age shown uncoloured: no review-age threshold setting exists. | DEC-0236 |
| 23 | Case age from first submission for clubs, membership requests and genetics receipts | CaseQueue | Age from last change: no first-submission timestamp is stored (needs a migration). | DEC-0238 |
| 24 | Loading skeleton for operational queues | CaseQueue, DataTable | Not built for queues that have server-action forms: a `loading.tsx` beside `page.tsx` suspends the re-render after `revalidatePath` and the form never leaves «در حال ثبت…». Needs the `(list)/` route-group pattern, which moves each page; it is safe only where the page has no server-action form (the breed register has one, so its `loading.tsx` was removed). | DEC-0238 |
| 25 | Whose clock a waiting case is on; assignment; ops homes other than association/genetics | `/assoc`, `/admin`, `/market`, `/content` | All queue cases count as the association's; «تخصیص‌نیافته» is unset; admin/market/content homes keep CountTiles without age (no case time from their queries). | DEC-0241 |
| 26 | SellerCard name links to the kennel page | K6 (`/animals-market/[id]`) | Name, city, «تأییدشده», breeds and registered name come from the approved kennel; the link is missing because no public kennel page exists. | DEC-0262 |
| 27 | K6 «والدین» (sire and dam) section | K6 | Not shown: publishing other owners' animal records on a listing is a product decision that was not taken; «تست اصالت والدین» stays as a fact row. | DEC-0259 |
| 28 | K12 chip read shows the animal and owner at once; Bluetooth reader state | `/vet/check-in` | Built as a search that never admits: an animal is named only when this vet already accepted its referral code (§11.3); a booked one asks for the code; every other number gets one neutral answer. The reader types into the field, so no connection state is claimed. | DEC-0262 |
| 29 | K8 «با ورود، شرایط استفاده از همزیست را می‌پذیرید.» | `/login` | Not shown: there is no terms-of-use page to link to, and the sentence would point at nothing. Support hours in the footer come from `contact.hours_fa` when set. | DEC-0261 |
| 30 | K6 main column extras: description, delivery, the seller's health note and sale reason | K6 | Kept in the main column under the facts: the design has no place for them, and the seller's words stay labelled as theirs. | DEC-0262 |
