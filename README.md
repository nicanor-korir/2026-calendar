# 2027 plan

A one-page year planner for the few events worth going to in 2027.

- **Limit:** you pick how many events you'll go to (4 to start with). When the places are full, you have to give one up to add another.
- **Reason:** choosing an event asks for one reason to go.
- **Decide by:** each event you're considering has a decision date, either a real deadline or six weeks before it starts.
- **Export to calendar:** downloads an `.ics` file with your events and decision dates, with reminders. Events you're going to also have an **Add to Google Calendar** link.
- **World events:** a separate list of well-known events to browse. They join your plan only if you choose **Consider**.
- **Looking back:** after an event, record whether you went and whether you'd go again.

Your choices are saved in your browser, not in this public repository. Use **Save backup** before clearing browser data or switching device.

## Changing the shortlist

Use **Add event** on the page, or edit [`js/events-2027.js`](js/events-2027.js) to change it for every device. Set `confirmed: false` when the dates don't come from the organiser.

## Running it

There is no build step: open `index.html`. To run the tests:

```bash
node --test tests/plan.test.js
```

## 2026

Last year's calendar is in [`2026/`](2026/), and [what changed and why](docs/2026-review.md) explains the redesign. Its scraping scripts are in `2026/scripts/`. Its two scheduled workflows are in `2026/workflows/`, where GitHub doesn't run them.
