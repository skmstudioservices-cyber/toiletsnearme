# Toilets Near Me — SERP snippet forensics v2 (titles + descriptions)

**Rechecked:** 1 Dec 2026, 21:35 IST · **Site:** https://toiletsnearme.pages.dev
**Sources:** git history of `src/pages/index.astro` · live page fetch · GSC Search Analytics (`data_state=all`)

---

## 0. Correction to my previous report

I said the homepage title was "rewritten again on 1 Dec". **That was wrong.** Verified now with `git show` on each commit:

| Commit | Date (IST) | Touched title/description? |
|---|---|---|
| `8cc6f2e` | 1 Dec 06:18 | No — body content only (fees, hours, accessible contents) |
| `dc99cfc` | 1 Dec 06:24 | No — body content only (fee/hours claims, page navigation) |
| `f67e4ae` | 1 Dec 06:28 | No — body content only (removed unsupported fee ranges) |
| `cd3a44a` | **26 Nov 18:36** | **Yes — this is the last snippet change** |

The current snippet has been live and unchanged for **5 days**. The 1 Dec work was content accuracy, not snippet churn.

---

## 1. Every snippet era, title and description

| Era | Live from | Title (rendered) | T.len | Description (rendered) | D.len |
|---|---|---|---|---|---|
| E1 | ≤3 Nov | Public Toilet & Washroom Near Me — Live Map of All Indian Cities | 64 | Find the nearest public toilet or washroom in seconds — live map covering all Indian cities. 8,178 facilities mapped, free and pay-and-use. | 139 |
| E4 | 6 Nov | Public Toilet Near Me — 8,178 Mapped, Free & Open 24h | 53 | Need a public toilet or washroom near you now? 8,178 facilities across 136 Indian cities — filter free, 24-hour, wheelchair & women's sections, then get directions. | 164 |
| E6 | 18 Nov | 8,178 Public Toilets & Washrooms — Live Map, 136 Cities (2026) | 62 | Free and paid toilets near you — 1,712 free to use, 310 open 24x7, 555 wheelchair-accessible across 136 Indian cities. Filter, tap a pin, get directions. No signup. | 164 |
| E7 | 20 Nov | Washroom Near Me — Public Toilet Map, 8,178 in 136 Cities | 57 | Washroom near me? 8,178 public toilets and washrooms mapped across 136 Indian cities — filter free, paid, 24x7 and wheelchair access, tap a pin for directions. | 159 |
| E8 | 25 Nov | Public Toilet Near Me — 8,178 Toilets in 136 Cities (Free & 24-Hour) | 68 | Public toilet near me? 8,178 toilets mapped across 136 Indian cities — 2,081 free, 326 open 24 hours, 687 wheelchair accessible. Filter, tap a pin, get directions. | 163 |
| E9 | 26 Nov 09:51 | Public Toilet Near Me — 8,178 Toilets in 136 Cities | 51 | 8,178 public toilets across 136 Indian cities — 2,081 free, 326 open 24 hours, 687 wheelchair accessible. Filter, tap a pin, get directions. | 140 |
| **E10** | **26 Nov 18:36 → now** | **Clean Public Toilet Near Me — 8,178 Washrooms, Free & 24-Hour** | **61** | Clean public toilets and washrooms near you — 8,178 mapped across 136 Indian cities. 2,081 are free, 326 open 24 hours. Tap a pin for directions. No signup, no app. | **164** |

Performance (homepage only, GSC):

| Era | Days | Imp/day | Clicks/day | CTR | Avg pos |
|---|---|---|---|---|---|
| E1 | 38 | 809 | 1.3 | 0.16% | 7.7 |
| E4 | 10 | 961 | 1.8 | 0.19% | 7.9 |
| E6 | 2 | 880 | 2.5 | 0.28% | 7.9 |
| E7 | 5 | 1,324 | 2.4 | 0.18% | 7.8 |
| E8 | 1 | 1,998 | 5.0 | 0.25% | 6.9 |
| E9 | 1 | 1,686 | 2.0 | 0.12% | 7.2 |
| **E10 (current)** | **5** | **2,167** | **5.2** | **0.24%** | **6.9** |

---

## 2. The finding that changes everything — this is a mobile-only site

GSC, 24 Nov – 1 Dec:

| Device | Impressions | Clicks | CTR | Avg pos |
|---|---|---|---|---|
| **MOBILE** | **17,910** | **55** | 0.31% | 6.8 |
| DESKTOP | 302 | 1 | 0.33% | **19.0** |
| TABLET | 16 | 0 | 0.00% | 5.9 |

**98.2% of all impressions are mobile.** Desktop sits at position 19 and is effectively out of the index.

Two consequences, both measurable:

1. **Mobile truncates descriptions around 120 characters.** Every description in the record is 139–164 characters, so the tail is always cut. What the current one hides on a phone is: *"Tap a pin for directions. No signup, no app."*
2. **Mobile truncates titles around 55–60 characters.** E10 is 61 characters, so `Free & 24-Hour` — the strongest hook in the title — sits at the edge on narrow screens. E4 (53), E7 (57) and E9 (51) fit.

---

## 3. Why CTR is 0.31% when position says it should be 4–6%

| Fact | Value |
|---|---|
| Average position (mobile) | 6.8 |
| CTR band for 4–6 / 7–10 | 4–6% / 2–3.5% |
| Actual CTR | 0.31% |
| Gap | **~13× below the floor of the band** |

Position is good; CTR is not a snippet-wording problem at this scale. The most likely cause is SERP composition: for `washroom near me` / `public toilet near me` Google almost always shows a **local pack with Maps results above organic**. When a pack occupies the top 3 slots, an organic result at position 6.8 has a practical CTR ceiling of roughly 0.3–1%.

That is checkable in one minute and it decides the strategy: search the two head terms on a phone, in an Indian city, and note whether a map pack or AI overview sits above the organic result.

---

## 4. Technical insights — what to look at next

| | Item | Why it matters | Evidence |
|---|---|---|---|
| 1 | 🔴 **`?q=` search is declared in schema but not implemented** | `WebSite.potentialAction` points to `/?q={search_term_string}`, but `mapapp.js` and `site.js` contain no `URLSearchParams` handling. Google is told the site supports a search URL it does not serve | `index.astro` line 22; grep of both JS files |
| 2 | 🟠 **Mobile snippet budget is exceeded on both lines** | Title 61 chars, description 164 chars — the two hooks ("Free & 24-Hour", "No signup") are the parts a phone cuts first | table above |
| 3 | 🟠 **Local pack may cap organic CTR** | See §3 — verify before changing any wording | hypothesis, one manual check |
| 4 | 🟡 **136 city pages created in one day (26 Nov)** | Crawl budget is finite and Googlebot fetches this host only ~20–30 times/day. Check GSC Pages report for "Discovered – currently not indexed" on the 121 new cities | CF request data, earlier run |
| 5 | 🟡 **FAQPage markup will not earn a rich result** | Google restricted FAQ rich results to authoritative government and health sites in 2023. Keep the markup for entity clarity, do not expect stars/accordions | schema in `index.astro` |
| 6 | 🟢 **Schema is present and valid** | WebSite + SearchAction + FAQPage, canonical self-referential, OG/Twitter tags present | `src/layouts/Base.astro`, `index.astro` |
| 7 | 🟡 **Desktop experience is effectively unranked (pos 19)** | Not worth optimising for desktop snippet; worth knowing so effort goes to mobile CWV and mobile layout | GSC device split |
| 8 | 🟢 **Snippet has been stable 5 days** | The best-performing window on record coincides with the longest quiet period since 20 Nov | git log |

---

## 5. Recommendation

**Hold E10 exactly as it is for 30 days.** It is the best measured performer in the record, it has already been stable for 5 days, and `washroom near me` is at position 5.4 — the best it has ever held.

Measure on the trailing 7-day average, read 3 days behind. Do not judge on a single day; the click base is 0–16/day.

**When the 30 days end**, the only two changes worth testing, in order:

1. Description to ≤120 characters with the hook in the first 100: `8,178 public toilets in 136 Indian cities — 2,081 free, 326 open 24 hours. Tap a pin for directions.` (110 chars, nothing lost on mobile)
2. If the local-pack check in §3 shows a pack above organic, stop testing titles entirely — the ceiling is the SERP, not the copy.

Both are inside the frozen file, so either needs your explicit ask.
