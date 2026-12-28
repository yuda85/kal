# kal — Design System (MASTER)

Global source of truth for UI. A page file in `pages/<page>.md`, if present, overrides this file for that page.

Derived from the ui-ux-pro-max skill (`"calorie nutrition tracker minimal mobile dashboard" --design-system`, variance 2, motion 2, density 6), with the adjustments listed under **Deviations**.

## Direction

- **Style:** Minimalism & Swiss — clean, functional, high contrast, generous white space, grid-based, no decoration.
- **Platform:** Mobile-first PWA, Hebrew, `dir="rtl"`. Desktop is the same layout, centered, max width 480px.
- **Tone:** One hero number per screen. Color only where it carries meaning.

## Color tokens

Define as CSS custom properties on `:root`; dark values under `@media (prefers-color-scheme: dark)`. Components use tokens only, never raw hex.

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `--bg` | `#F8FAFC` | `#0B0F14` | Page |
| `--card` | `#FFFFFF` | `#111827` | Cards, sheets |
| `--fg` | `#0F172A` | `#F1F5F9` | Primary text |
| `--fg-muted` | `#475569` | `#94A3B8` | Secondary text |
| `--border` | `#E2E8F0` | `#1F2937` | Hairlines |
| `--primary` | `#0F6E56` | `#34D399` | Primary action (FAB, Save) |
| `--on-primary` | `#FFFFFF` | `#052E22` | Text/icons on primary |
| `--out` | `#1D9E75` | `#34D399` | Calories out, on-track status |
| `--in` | `#EA580C` | `#FB923C` | Calories in, macros |
| `--neutral-bar` | `#888780` | `#6B7280` | Neutral data: weigh-in dots, target line, logged-deficit tint |
| `--danger` | `#DC2626` | `#F87171` | Over cap, missing day, destructive |
| `--warning-bg` / `--warning-fg` | `#FEF3C7` / `#92400E` | `#422006` / `#FCD34D` | Constraint warnings |
| `--success-bg` / `--success-fg` | `#D1FAE5` / `#047857` | `#064E3B` / `#6EE7B7` | Status chips |
| `--danger-bg` / `--danger-fg` | `#FEE2E2` / `#B91C1C` | `#450A0A` / `#FCA5A5` | Red flag: no food logged |
| `--missing` | `#EA580C` | `#FB923C` | Orange row edge: steps or weight not entered (non-text, ≥ 3:1) |
| `--missing-bg` / `--missing-fg` | `#FFEDD5` / `#9A3412` | `#431407` / `#FDBA74` | Orange flag: steps or weight not entered |
| `--star` | `#B45309` | `#FBBF24` | Filled star on a saved tip (paired with `aria-pressed` and label) |
| `--great` | `#7C3AED` | `#A78BFA` | Top of the great-day steps gradient and its sparkle (with the count and the tier legend) |

Status is never conveyed by color alone: always pair with text and/or an icon.

## Typography

- **Font:** Heebo (Google Fonts, variable 100–900, Hebrew + Latin). Weights used: 400, 500, 700.
- **Numbers:** `font-variant-numeric: tabular-nums`. Numeric strings (`1,650 / 2,100`, `88.2 kg`) are wrapped with `dir="ltr"` / `unicode-bidi: isolate` so they never reorder inside RTL text.
- **Scale:** hero 34px/500 · screen title 15–17px/500 · body 15px/400 (never below 12px) · caption 12px · line-height 1.5.

## Spacing and shape

- Spacing scale (4px base): 4, 8, 12, 16, 24, 32.
- Radius: 8px controls, 12px cards, 20px sheets.
- Hairline borders; no shadows except the bottom sheet.
- Touch targets ≥ 44×44px; ≥ 8px between targets.
- Respect `env(safe-area-inset-*)` for bottom nav, FAB, and sheets.

## Layout and RTL

- CSS logical properties only (`margin-inline-start`, `padding-inline-end`, `inset-inline-end`).
- FAB sits at the inline end (bottom-left in RTL).
- Chart time axes stay left-to-right (chart convention); legends and tooltips are RTL.
- Bottom navigation: 4 tabs (היום, שבוע, משקל, טיפים), icon + label, active tab uses `--out`.

## Components

- **Bullet bar:** 8px track (`--card` on `--bg` contrast), fill color by meaning, 2px marker for caps/targets, label and `value / target` text above.
- **KPI card:** muted 11–12px label, 16–20px/500 value, one-line context below.
- **Entry row:** time (muted, tabular) · name · kcal (end-aligned); hairline divider.
- **Bottom sheet (quick-add):** segmented tabs ארוחה · משקל (activity moved to the check-in sheet); macros hidden behind "+ מאקרו".
- **Hero (Today):** "נשאר לאכול" label; the remaining number (hero 34px/500) with "מתוך <target>" (20px/400, `--fg-muted`) on the same baseline.
- **Today tiles (§22):** under the hero, cards in a 2-column grid: "אכלתי היום" and "ממוצע ליום השבוע", then "גירעון מצטבר השבוע" full width; muted 12px label, 20px/500 value, muted 12px line under it. The deficit tile always carries the weight evidence (predicted and actual change), never a success colour; a negative total is titled "עודף מצטבר" without a minus (week and weight screens too), and finished days without logged food are named in a line under it as not counted.
- **Weigh-in prompt (§22):** the weight quick-add sheet, opened by itself, with a one-line reason above the field and "לא עכשיו" next to שמירה; once a day.
- **Check-in sheet:** bottom sheet; opens with the honesty block ("תהיה כנה": what was skipped or avoided, "המטרה היא מעקב, לא שיפוט") next to the owner's photo (96px, 9:16, chosen once from the phone, kept only on the device; a dashed "הוספת תמונה" slot until then, "החלפת תמונה" under it after); food status line (danger while no food is logged); steps input with the default as placeholder; workout type chips (44px); calories and optional duration inputs only when a type is chosen, with the active-vs-total hint (and a walk/run-as-steps hint for Cardio); optional weight with the carried weight as placeholder; לא עכשיו · שמירה.
- **Target card (Today, §22):** title "למה היעד היום X?" (15px/500); one plain sentence answering it (burn, the deficit and the pace it buys, the constraint when it moved the target); a `--bg` note with a trending-up icon in `--out`: "מה מעלה את היעד" (steps above the default with kcal per 1,000, workouts); today's steps in muted text with a footprints icon; a closed `<details>` "איך זה מחושב" (44px summary, chevron) holding the equation (numbers 20px/500, target 700) and the burn lines (values end-aligned, signed with a real minus, zero muted).
- **Today streak chip (§19):** first chip in the top row, before the weigh-in and "סגירת יום"; flame icon `--in`, the count and "ימים" ("יום אחד" without a number at a 1-day streak), shown from a 1-day streak. Today counted: solid outline, coloured flame. Not yet: dashed muted outline, muted flame and " · היום?". Not a button: `role="img"` with a one-sentence `aria-label` ("רצף דיווח 12 ימים, היום עוד לא דווח").
- **Week steps card:** card between the in/out chart and the day rows; muted "צעדים" label, the average 26px/500 with "ממוצע ליום" 13px muted 8px after it, a legend row (dashed swatch "לפי N ימים שהסתיימו", 2px `--out` swatch "יעד 10,000"); then the steps chart and a tier legend row (8px swatches: מתחת ל-4,500 · עד 10,000 · יעד · ✦ מעל 13,000).
- **Steps-card records row (§19):** under the steps chart, above the tier legend; three centred stats (muted 12px label, 16px/500 value): "רצף 10K" (days, "יום אחד" without a number at 1), "שיא יום" (steps with the date under it), "שיא שבוע" (mean with the week's Sunday under it); "—" without a record.
- **Full week card (§19):** card under the week header; muted "שבוע מלא" (perfect: "✦ שבוע מושלם" and a `--great` border), N/M at 20px/500, seven 14px dots from Sunday: full = `--out` fill, finished and not full = `--missing` outline, open (today not full yet, future, before the goal) = dashed `--fg-muted`. `aria-label` carries the score.
- **Week rows:** each day is a block: label, workout tags ("type kcal") and flags, net at the end; under it a muted 12px line "נכנס · יצא · צעדים · משקל" with tabular numbers ("—" for steps not entered or no weigh-in). Finished days get a 3px row edge and a text flag: red (`--danger`, `--danger-bg/fg`) "לא הוזן אוכל" (its in and net are "—"); orange (`--missing`, `--missing-bg/fg`) "חסר: צעדים · משקל". Today and days before the goal start are never flagged.
- **Month calendar:** 7-column grid from Sunday; each cell shows the day number and the workout type as text; background is supplementary (deficit / surplus / not logged "!"). Deficit days get a grey `--neutral-bar` tint, never green: only the weight reality check may look like "on track". The check-in food line is neutral when the day is logged, danger while no food is logged.
- **Weight screen:** week header with ‹ › arrows ("השבוע" / "שבוע 6.12" + dates, back stops at the goal start week); hero = the week mean (34px/500, "ק״ג ממוצע"), then the change from the week before (`--out` when down) and a muted line "גירעון מצטבר · צפוי · בפועל"; progress bar (bullet-bar track) start → target with "ירדו · נשארו", with a 2px tick every 2 kg (reached `--out`, others `--fg-muted`) and "אבן הדרך הבאה: −4 ק״ג · עוד 0.7" under it (flag icon, "הגעת ליעד" at the target); reality line full width; two-week day chart; the chosen week's weigh-in rows (day · kg, missing day muted "לא נשקלת"); report-gap card; add button.
- **Tip card:** card with a muted 12px topic label, title 16px/600, body 15px/400 line-height 1.6 (`--fg`), optional action line 14px/500 `--out` with an arrow icon; star button 44×44 at the inline end (outline `--fg-muted`, filled `--star` when starred, `aria-pressed`).
- **Video card:** like a tip card; a 48×64 play tile (`--border` background, play icon), title, "Instagram · 28.9" muted, the take as a quote with a 3px `--out` inline-start border, "צפייה" (opens a new tab) and a delete icon button (confirm dialog).
- **Filter chips:** 36px high (44px hit area), pill, `--border` outline; active chip `--primary` fill with `--on-primary` text; one row that scrolls sideways inside itself.
- **Celebration dialog (§19):** a 60% black scrim, a centred card (radius 20px), but centred text: a 64px circle icon — streak flame `--in`, perfect week sparkles `--great`, weight milestone flag `--out`, best week trophy `--great`, 10K streak and best day footprints `--out` — title 22px/700, one muted line, a full-width primary "יאללה" (focused on open; Escape closes). Several at once: "כמה הישגים חדשים" and a list. Opens before the 22:00 check-in.
- **Toast:** short, past tense ("נשמר"), 3s, above the bottom nav.
- **Confirm dialog:** only for delete.

## Charts (Chart.js)

| Screen | Chart | Encoding |
|---|---|---|
| Today | Bullet bars (CSS) | kcal `--out`, protein/carbs/fat `--in` (every macro has a target), cap marker |
| Week | Grouped bars | in `--in` (no bar on a day without logged food), out `--out`; finished day without food = dashed `--danger` outline + marked row |
| Week, steps | Day bars (inline SVG, not Chart.js) | seven slots Sunday to Saturday; bars from zero with the count above (10px muted), coloured by tier against the 10,000 goal: < 4,500 `--danger`, < 10,000 `--in`, ≤ 13,000 `--out`, > 13,000 gradient `--out` → `--great` with a `--great` sparkle; today bold day letter and "עד עכשיו"; finished day without steps = short dashed `--fg-muted` outline with "לא הוזן"; goal as a solid 1.5px `--out` line, average as a dashed `--fg-muted` line. The tiers grade steps only, never weight progress |
| Weight | Two-week day line (inline SVG, not Chart.js) | 14 day slots (the week before, then the chosen week) labeled by day letter, a dotted `--border` divider between them; one point per real weigh-in `--neutral-bar`, today `--out` and larger; one line per week, weeks not joined; kg above the chosen week's points only (9px); the week before at 50% opacity; each week mean a dashed `--fg-muted` line over its own days, legend ("השבוע X · שבוע קודם Y", 14px dashed swatch) above the chart; axis fits the data |

Every chart has a text summary next to it (hero number, status chip, or KPI cards) so no information lives only in the chart.

## Icons

Lucide via `@lucide/angular` (standalone `<svg lucideX>` components), outline, 18–22px. No emoji as icons. Icon-only buttons get `aria-label`.

## Motion

CSS transitions 150–250ms, `ease-out`, on opacity/transform only. Honor `prefers-reduced-motion: reduce` (no transitions). No animation libraries.

## Forms

- Visible labels, never placeholder-only.
- `inputmode="decimal"` for kcal, grams, kg; `inputmode="numeric"` for steps.
- Inline errors next to the field; validate on blur and submit.

## Deviations from the skill output

| Skill suggested | Using | Why |
|---|---|---|
| Inter | Heebo | Inter has no Hebrew glyphs |
| Primary `#059669` with black text | `#0F6E56` with white text | White on `#059669` fails 4.5:1 |
| Mint background `#ECFDF5` | Neutral `#F8FAFC` | Keep green for meaning only |
| Hero + Testimonials pattern | Not used | Landing-page pattern; this is an app |
| GSAP scroll reveal | CSS transitions | No animation dependency needed |
| (no RTL match in the database) | Guidance above | General RTL practice, not a database result |
| CSS transitions 150–250ms only | A 900 ms confetti burst on the celebration dialog (transform and opacity, 16 pieces, none under reduced motion) | The owner asked for a celebration that feels special (§19) |

## Pre-delivery checklist

- [ ] Text contrast ≥ 4.5:1 in light and dark
- [ ] Touch targets ≥ 44px; safe areas respected
- [ ] Focus states visible; keyboard reachable
- [ ] `prefers-reduced-motion` respected
- [ ] No color-only status
- [ ] Numbers isolated LTR and tabular
- [ ] Layout checked at 375px and 768px, no horizontal scroll
