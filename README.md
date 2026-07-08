# SETT

A calm, local-first record of everything you train. It captures a workout in
seconds, remembers how you did it last time, quietly suggests the next step, and
hands your history back as an archive worth reopening.

SETT's one job is to be **a record you trust** — not a coach, not a game. No
streaks, no badges, no confetti, no red dots. When a decision is ambiguous, it
chooses calm and honest over motivating.

## The three surfaces

- **Library** (paper mode) — the archive, and the hero. A vertically scrollable
  ledger of past sessions, each rendered as a typeset entry. Search, session
  detail, and an understated all-time-top-set treatment in brass.
- **Now** (instrument mode) — the live set. One thing on screen: the current
  exercise, the current set, large numerals, the previous value ghosted in
  place. A quiet rest timer. A two-tap stamp for the long tail.
- **Glance** — an honest, non-judgmental view of recent activity.

## The nudge

When you start a lift you've done before, SETT ghosts a suggested next set from
your own history and a transparent progression rule:

> **+2.5 kg if you hit all your reps last time, otherwise repeat.**

It can always show its reasoning on tap ("why?"). Tap to accept, or override
freely — it never pushes, only offers. The rule lives in one inspectable
function (`src/data/progression.ts`), so the explanation is always literally
true.

## Local-first

Everything — sessions, sets, and your (fully editable) exercise list — persists
in **IndexedDB**. No login, no account, no backend calls for core data. The
record survives reloads and is genuinely yours.

## The signature moment

Moving from the Library into a live set dims the room and brings a single light
up on the bar — the one orchestrated transition in the app. Everything else
stays quiet. `prefers-reduced-motion` is respected.

## Run it

```bash
npm install
npm run dev      # start the dev server
npm run build    # typecheck + production build
```

On a first run the record is empty. Log your first set, stamp an activity, or
tap **explore with a sample record** on the empty screen to see the Library full.

## Design system

- Type: **Newsreader** (serif, display & body) and **IBM Plex Mono** (labels,
  units, numerals).
- Two grounds: cool paper for the archive, a dark instrument gradient for the
  live set. A single earned **signal teal** accent for the nudge and live cues;
  **brass**, sparingly, for real weight moved. Tokens live in
  `src/styles/base.css`.
