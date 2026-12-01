# Toilets Near Me — SERP snippet forensics

**Analysis date:** 1 Dec 2026 · **Site:** https://toiletsnearme.pages.dev
**Sources:** git history of `src/pages/index.astro` (336 commits) · Cloudflare Pages deployment log · GSC Search Analytics (`data_state=all`, 25 Sep – 30 Nov) · Cloudflare `httpRequestsAdaptiveGroups` (Googlebot)

Everything below is measured. Where a number is thin (1–2 day era), it says so.

---

## 1. The headline finding — the current snippet is the best performer on record

| Era | Live from (IST) | Snippet | Days | Imp/day | Clicks/day | CTR | Avg pos |
|---|---|---|---|---|---|---|---|
| **E10 (current)** | 27 Nov | **Clean Public Toilet Near Me — 8,178 Washrooms, Free & 24-Hour** | 4 | **2,167** | **5.2** | 0.24% | **6.9** |
| E7 | 20 Nov | Washroom Near Me — Public Toilet Map, 8,178 in 136 Cities | 5 | 1,324 | 2.4 | 0.18% | 7.8 |
| E4 | 6 Nov | Public Toilet Near Me — N Mapped, Free & Open 24h | 10 | 961 | 1.8 | 0.19% | 7.9 |
| E1 | 25 Sep | Public Toilet & Washroom Near Me — Live Map of All Indian Cities | 38 | 809 | 1.3 | 0.16% | 7.7 |
| E8 | 25 Nov | Public Toilet Near Me — N Toilets in X Cities (Free & 24-Hour) | 1 | 1,998 | 5.0 | 0.25% | 6.9 |

There is **no earlier snippet that outperformed the current one** on clicks/day, impressions/day or position. The current title is not the problem — it is the best of the nine.

## 2. Why it looks like a collapse

| Cause | Effect |
|---|---|
| GSC lag | Data lags 2–3 days. 1 Dec reads 0 impressions; the last complete day is 30 Nov. Any dashboard showing "today" will look like a crash. |
| Tiny click base | 0–16 clicks/day. On 2,000–2,500 impressions, a 16-click day followed by a 4-click day is ordinary variance, not a trend. |
| "15 to 3" is the click series, not impressions | Impressions went 3,043 → 3,142 → 2,463 across 28–30 Nov, the highest of the month. |

## 3. The query that actually matters

`washroom near me` — position by era:

| Era | Impressions | Clicks | Position |
|---|---|---|---|
| E1 (Sep–3 Nov) | 3,847 | 7 | 8.4 |
| E4 (6–16 Nov) | 3,113 | 8 | 7.7 |
| E7 (20–25 Nov) | 1,613 | 4 | 6.7 |
| **E10 (current)** | **2,307** | **14** | **5.4** |

Position 5.4 is the best this query has ever held, and 14 clicks in 4 days is the best click rate it has ever produced. The 26 Nov change that put "Washroom Near Me" back into the title is the single most successful snippet change in the record.

`public toilet near me` sits at 7.1 (was 7.2 in September) — flat. `toilet near me` at 6.8 — improved.

## 4. The pipeline, with the steps that were missed

| # | Stage | What the record shows | Why it distorts the read |
|---|---|---|---|
| 1 | Title/meta edited in `src/pages/index.astro` | 9 distinct titles since 25 Sep; 7 changes between 25 Nov and 1 Dec | The line is frozen by `docs/DO-NOT-TOUCH.md` — it was edited 7 times in 6 days |
| 2 | Commit → deploy | Not every commit shipped. The 26 Nov 09:44 deploy **failed** (`1134515`), so that title never went live | Some "changes" in the history never reached Google |
| 3 | Deploy → Googlebot recrawl | Googlebot fetches only **~20–30 requests/day** for this host | Snippet updates take days, not hours. Measuring the next day measures nothing |
| 4 | Recrawl → SERP snippet swap | Google may rewrite titles it dislikes | GSC never shows the displayed snippet — we correlate source title to outcome, not the text users saw |
| 5 | Snippet → impressions/clicks | GSC lags a further 2–3 days | A 7-day window around a change contains at most 3 usable days |
| 6 | **Confounder A** — city expansion | 26 Nov: 15 → 130 cities (live now 136), ~115 new pages at once | Changes crawl allocation and internal links to the homepage. Any metric shift after 26 Nov is not attributable to the title alone |
| 7 | **Confounder B** — data refresh | 26 Nov OSM refresh changed the facility count in the title (7,714 → 8,178) | The rendered snippet text changed even when the template did not |
| 8 | **Confounder C** — position drift | Homepage position 8.2 → 6.9 over the month | Impressions rose because ranking improved, not because the title attracted more impressions |

The real driver of the impression growth is **position**, not wording: +168% impressions arrived with a 1.3-position improvement. Title text mostly affects CTR at a fixed position.

## 5. Recommendation

**Hold E10 — the current snippet — for 30 days, unchanged.**

- It is already the best measured performer.
- It contains both head terms ("toilet" and "washroom"), the live count, and the "Free & 24-Hour" hook.
- Changing it again restarts the clock on a page whose key query is finally at position 5.4.

**Measurement rule for the 30 days:** judge on the trailing 7-day average of clicks and CTR, read 3 days behind, never on a single day. One 4-click day is not a signal.

**If a test is wanted after the hold,** the only defensible variant is the one that keeps "Washroom Near Me" first: `Washroom Near Me — 8,178 Public Toilets, Free & 24-Hour`. E7's structure (washroom-first) produced 2.4 clicks/day at position 7.8; the current produces 5.2 at 6.9. Test one, hold 30 days, compare 7-day averages.

## 6. Caveats

- Era E8 (25–26 Nov) lasted one day and E3/E5/E6 two days each — their numbers are directional only.
- GSC shows impressions and clicks, not the rendered SERP snippet.
- Clicks below 20/day are Poisson-noisy; single-day comparisons are not evidence.
