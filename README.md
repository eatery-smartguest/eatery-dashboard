# Eatery sales dashboard

A static web page. It holds **no sales data**: when you open it, it asks the Google Sheet for the numbers
through a small Apps Script web app, using a password that only you know.

- Open the page, type the password once. The browser remembers it.
- Add the day's numbers in the Google Sheet (`Daily_Data`). Reload the page and they show up.
- Months missing from `Monthly_Data` are rebuilt from the daily rows. The month in progress is marked "so far".

Edit `WEBAPP_URL` (the `URL_` constant near the bottom of `index.html`) only if the Apps Script is deployed again as a new web app.
Targets: add a `Targets` tab to the sheet with `Year, MonthNumber, Target_EGP` (the Apps Script must return it, see below). A row with MonthNumber `0` is the target for the whole year (e.g. `2026, 0, 115000000`). The Overview shows two donuts: the selected month against its target, and the year up to that month against the year target.
- **+ Add day** (top right): paste the daily message or type the numbers. The day is written to `Daily_Data`;
  if the day is already saved you see old and new and must press **Replace saved day**. Every write is logged in the `Entry_Log` tab.
- The Apps Script code is in `apps-script/Code.gs` (backup copy). After changing it: Deploy > Manage deployments > edit > New version.

Tests: `node tests/conv.test.js`, `node tests/logic.test.js`, `node tests/entry.test.js`, `node tests/apps-script.test.js`.

## Install as an app
The page is a PWA (`manifest.webmanifest` and `icons/`). Android and laptop Chrome: menu > Install app. iPhone Safari: Share > Add to Home Screen. It still needs the internet: sales are read live from the sheet and are never stored in the app.

## Analyst additions (Overview)
- **Growth bridge**: sales change against last year split into a guest effect and an average-check effect (they add up exactly). A running month is compared day for day with the same weekdays 364 days earlier, never with a full month.
- **Unusual days**: days 30% or more away from the usual same weekday (the 8 before it).
- **Season note** under Daily sales: Ramadan and Eid days in the month (approximate dates, listed in `HOLIDAYS` in the template).
- A running month no longer shows "vs last month" or the "In short" text, which compared a few days with a full month.

## Visual additions (23 Nov 2026)
- **Sparklines** on the Sales, Guests and Average check cards (last 12 complete months).
- **Calendar**: the month as a heat map, darker means higher sales (Saturday first).
- **Pace to target**: running total, straight target line and forecast (needs a target in `Targets`).
- **Waterfall** inside Growth bridge (bars start above zero, and the card says so).
- **Shaded Ramadan and Eid days** on the Daily sales chart.
- Everything is static: no sound, no extra animation.
- To go back to the version before these additions: branch `backup-before-visuals` (commit aa26e9d).

## Arabic / English
The **AR / EN** button in the header switches the whole dashboard to Arabic (right-to-left) and back. The choice is kept in the browser (`eatery_lang`). Translation lives in the `/*I18N*/` block of `index.html`: labels in a dictionary, sentences as patterns. Text without a rule stays English. Test: `node tests/i18n.test.js`. Backup before this change: branch `backup-before-arabic`.

## Same month last year (Overview)
A donut and list for the selected month against the same month of the previous year: achieved, remaining to match last year, last year's full month, and (for a running month) last year's same days with the % difference. No sheet setup needed.

## Year growth (Years page)
Two selected years compared over the full months present in both: growth % of sales, guests and average check (cards, monthly bar chart, table), the split of the sales change between guests and average check, and whether growth is speeding up or slowing down (first half vs second half of the matched months).

## Cleanup (2026-12-19)
Removed duplicates: Overview "In short" (covered by KPI deltas and Growth bridge), Overview "Average sales by weekday" (kept in Patterns), Years "across the year" chart (the metric switch now sits on "Every month, every year"; the chart is on Sales and Guests pages).

## Periods moved into Years
The separate "Periods" page is now a toggle at the top of the Years page ("By month and year" / "Custom periods"). Old `#periods` links still work and open that view.

## Months and Years are separate pages
- **Months**: one month against the same month of another year (In short, what went up/down, all numbers, daily charts, weekday table) plus the "Custom periods" toggle.
- **Years**: whole-year results only: year growth (sales, guests, average check), what drove it, month-by-month growth, growth table, and "Every month, every year" with the metric switch.
Old `#periods` links open Months > Custom periods.

## Ramadan-aware comparisons
- Years: "Without Ramadan and Eid" (per-day sales, guests, check outside the fast and Eid al-Fitr) and "Ramadan against Ramadan".
- Months: when the two months hold 4+ different days of Ramadan/Eid, a card compares them per day without those days.
Dates are the approximate ones in HOLIDAYS / RAMADAN.

## Three pages
Overview, Comparisons (Months / Years / Custom periods toggle) and Details (Sales / Guests / Patterns / Payments toggle). Old hashes (#sales, #guests, #patterns, #payments, #months, #years, #periods) still open the right view.
Ramadan and Eid dates follow Egypt's Dar al-Ifta (2027 is expected, check when announced).

## Overview, one management screen
Order: What needs action (up to 3 items, worst first), 4 numbers (sales and guests and average check against the same days last year, plus the month forecast while the month runs), where the month stands (targets, same month last year, outlook, pace), why it changed, day by day, then all-data insights. Removed the separate Alerts and "Needs attention" cards (merged into the action card), and the 8-week-forecast duplicate. Backup branch: `backup-before-overview-redo`.

## 7-day average and year-to-date line
Daily sales now has a 7-day average line over the faint daily line. Overview has "Year so far against last year": running totals from 1 January to the end of the selected month, this year against last year. Backup branch: `backup-before-ma-ytd`.

## Forecast range and statistical unusual days
- Month outlook and the forecast number now show a likely range. It comes from how far the weekday forecast has been off over the same number of days in the last 240 days (outside Ramadan and Eid), 5th to 95th percentile. Checked on 63 past cut points (day 7, 14, 21 of each month since Feb 2025): the month ended inside the range 49 times (78%); most misses were Ramadan months or December. A note appears when Ramadan or Eid falls in the rest of the month. The forecast itself now ignores Ramadan and Eid days in its 8-week reference.
- Unusual days: each day against the median of the last 8 same weekdays outside Ramadan and Eid, flagged when 3 times further than their robust spread (MAD, with a 10% floor). Ramadan/Eid days are labelled. Test: `tests/forecast.test.js`. Backup branch: `backup-before-forecast-range`.

## Weekday by month and Guests or price (Details > Patterns)
- "Weekday by month": heat map of average sales per day, weekday against the last 12 full months.
- "Guests or price": each of the last 12 months against the same month last year, guests per day and average check with their changes, and which one moved more. Backup branch: `backup-before-heat-mix`.

## Data quality (Details > Payments)
New "Data quality" card on top: missing days between the first and last day, days with no sales or no guests, identical sales and guests two days running, average check far (1.8x) from the last 30 days, and the Visa + Cash + Instapay check. Latest 10 of each kind. Test: `tests/quality.test.js`. Backup branch: `backup-before-quality`.

## Share and export (bottom of Overview)
- "Copy weekly summary": last 7 days against the 7 before (sales, guests, average check, best and lowest day, month so far against target), as plain text for WhatsApp. Arabic when the page is in Arabic.
- "Download Excel file": every daily row as `eatery-daily-sales.csv` (date, weekday, sales, guests, average check, Visa, Cash, Instapay), with a byte-order mark so Excel opens it cleanly. Test: `tests/export.test.js`. Backup branch: `backup-before-export`.

## Checks while adding a day
Besides the existing checks (date, limits, Visa + Cash + Instapay against the total, replace-or-keep when the day exists), the "+ Add day" form now warns, without blocking, when days are missing between the last saved day and the new one, when sales are more than double or less than half the usual same weekday (median of the last 8), and when the average check is far from the usual. Test: `tests/entry.test.js`. Backup branch: `backup-before-entry-checks`.

## Instapay start date
Instapay began on 22 April 2025 (first payment in the sheet). Before that date the Payments check flags any gap over 1,000 EGP between the total and Visa + Cash, because there was no other payment method. After it, the old rule stays. Constant: `INSTA_START` in the logic block. Backup branch: `backup-before-insta-start`.

## Faster add-day
Copy the day's message in WhatsApp, press "+ Add day": the form reads the clipboard (the browser may ask once to allow it) and, if it looks like a daily message (3 or more fields found), fills every box at once. Pasting into the message box also fills at once, so the Fill button is only needed for typed text. If the clipboard has something else or access is refused, the form opens normally. Backup branch: `backup-before-quick-paste`.

## Clipboard fill skips a day that is already saved
After saving, the same message is still on the clipboard. Opening "+ Add day" again used to refill that day and lead to a replace prompt (visible in Entry_Log as the same day saved twice a few seconds apart). The form now leaves the boxes empty and says the copied message is for a day that is already saved with the same total. Backup branch: `backup-before-clipboard-fix`.

## Fill from any change in the message box
Phone keyboards insert the clipboard as ordinary input, so the paste event never fired and the Fill button was needed. The message box now fills the form 350 ms after any change when 3 or more fields are recognised, once per new text. Backup branch: `backup-before-input-fill`.
