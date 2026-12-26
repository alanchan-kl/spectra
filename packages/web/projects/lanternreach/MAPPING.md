# Lanternreach: old e2e test → spectra scenario

One row per test of the old suite (`lanternreach/e2e`, 119 tests, each run at 390×844 and 360×640).
`pnpm parity:lanternreach` checks this table against the old suite (while it still exists) and
against spectra's scenarios. **Module** is the `features/<module>/` folder the test belongs to;
**Scenario** is the spectra title path, `Feature › Scenario` (an Outline row adds ` › <row title>`).

| Old file | Old test | Module | Scenario |
|---|---|---|---|
| begin-journal.spec.ts | tap to begin: the title scene waits behind a full-screen button, one tap opens the title | onboarding | Begin › Tapping to begin opens the title |
| begin-journal.spec.ts | journal on a fresh profile: 4 secret and 4 ending slots, all unfound (360x640) | journal |  |
| begin-journal.spec.ts | journal on a fresh profile: 4 secret and 4 ending slots, all unfound (390x844) | journal |  |
| begin-journal.spec.ts | journal shows a seeded secret and ending | journal |  |
| begin-journal.spec.ts | Escape closes the journal | journal |  |
| begin-journal.spec.ts | a saved game in progress: the same tap goes straight to the day, not the title | journal |  |
| collection.spec.ts | a full win shows its epilogue as new and its badges; reload keeps them and counts once | journal |  |
| collection.spec.ts | the Journal lists what was collected | journal |  |
| collection.spec.ts | a second game with the same secret and ending shows the epilogue without "New" | journal |  |
| collection.spec.ts | an old v1.2 journal still shows its secrets and endings | journal |  |
| collection.spec.ts | guided › a guided win shows the epilogue and no badges | journal |  |
| day.spec.ts | day starts with the event card and no targets; begin shows targets | day |  |
| day.spec.ts | talking shows the hint and adds it to the notebook | day |  |
| day.spec.ts | only one new hint a day: the second person has nothing new, the first is kept | day |  |
| day.spec.ts | Corin has no hint, and talking to him does not use the day’s hint | day |  |
| day.spec.ts | reload after begin keeps the day screen and the hint | day |  |
| day.spec.ts | reload before begin keeps the event card (nothing was started) | day |  |
| day.spec.ts | Esc closes the notebook and focus returns to the day | day |  |
| day.spec.ts | events and the notebook over a whole run (seed 4, the truth plan) › Day 2 stranger: the card, then the innkeeper’s tip in the notebook | day |  |
| day.spec.ts | events and the notebook over a whole run (seed 4, the truth plan) › Day 3 Pip is ill: he is absent (no target), everyone else can be talked to | day |  |
| day.spec.ts | the moved-up wedding › with the proof found, the card says it is your last day | day |  |
| day.spec.ts | the moved-up wedding › without the proof, the day is quiet (the wedding is not moved up) | day |  |
| day.spec.ts | morning stroll (motion on) › targets appear only after the stroll | day |  |
| day.spec.ts | morning stroll (motion on) › before begin, people stand at home; a reload after begin puts them at their spots at once | day |  |
| events-visual.spec.ts | event scenes (static frame) › calm: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › market: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › storm: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › pip-ill: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › patrol: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › stranger: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › quiet: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › moved-up: the world shows the engine's event and the seed's dressing | town |  |
| events-visual.spec.ts | event scenes (static frame) › storm carries into that night | town |  |
| events-visual.spec.ts | event scenes (static frame) › a dressing-heavy seed | town |  |
| events-visual.spec.ts | event scenes (static frame) › patrol, reduced motion: Bram stands still at the first patrol stop | town |  |
| events-visual.spec.ts | patrol (motion on) › Bram walks his loop with no stale button, and stops when selected | town |  |
| events-visual.spec.ts | ambient (motion on) › smoke and gulls run; a quiet day screenshot with motion | town |  |
| events-visual.spec.ts | ambient (reduced motion) › reduced motion turns ambient off | town |  |
| full-run.spec.ts | scenario seeds › truth: the engine still gives "truth" after 4 day(s) | endings |  |
| full-run.spec.ts | scenario seeds › hollow: the engine still gives "hollow" after 4 day(s) | endings |  |
| full-run.spec.ts | scenario seeds › wedding: the engine still gives "wedding" after 4 day(s) | endings |  |
| full-run.spec.ts | scenario seeds › caught: the engine still gives "caught" after 4 day(s) | endings |  |
| full-run.spec.ts | scenario seeds › caught-early: the engine still gives "caught" after 2 day(s) | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › a new game starts on Day 1 of 4 with Doubt 0% and Suspicion 0/5 | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › the journal records the run | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › Play again wipes the save and returns to a fresh Title | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › a day offers exactly one whisper: the day screen is gone once the night starts | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › real speed › plays 4 days with the night animating to "Truth revealed" (AC-7 happy path) | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › ending: truth › reaches "Truth revealed" and the screen matches the engine | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › ending: hollow › reaches "Hollow victory" and the screen matches the engine | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › ending: wedding › reaches "Wedding goes ahead" and the screen matches the engine | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › ending: caught › reaches "Caught" and the screen matches the engine | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › ending: caught-early › reaches "Caught" and the screen matches the engine | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › early catch › Suspicion 5/5 ends the run at once: "Caught" before Day 4, no further day offered | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › grade on the ending › truth: the ending shows the engine's grade | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › grade on the ending › hollow: the ending shows the engine's grade | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › grade on the ending › wedding: the ending shows the engine's grade | endings |  |
| full-run.spec.ts | AC-2 / AC-7: a full run through the UI › grade on the ending › caught: the ending shows the engine's grade | endings |  |
| guided.spec.ts | first launch → Show me around: game 1 shows one meter, Wren’s intro, the pointer, no lies | onboarding |  |
| guided.spec.ts | a finished guided game explains itself and moves the path on once | onboarding |  |
| guided.spec.ts | first launch → I know the way: the full game, no intro | onboarding |  |
| guided.spec.ts | a player who has finished games before is never asked | onboarding |  |
| guided.spec.ts | the menu switch applies to the next game, not this one | onboarding |  |
| layout.spec.ts | the open dialogue sits above the town: no name plate or tap target shows through it | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › fast double taps do not zoom the page (pinch zoom still allowed) | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › every townsperson wears a name plate, none overlap (seed 1) | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › every townsperson wears a name plate, none overlap (seed 42) | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › every townsperson wears a name plate, none overlap (seed 500) | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › Title, and the How to play modal over it | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › Day: the town, then every townsperson’s dialogue | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › Day: the in-game menu modal (with Start over) | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › Night (longest log) and Ending, on a run that finds clues and hears the truth | quality |  |
| layout.spec.ts | AC-5: fits the screen, big enough to tap › Day 4: the dialogue with every card unlocked still fits | quality |  |
| layout.spec.ts | v1.1: event card, hint and notebook fit (Review Focus 5) › the event card fits and "Begin the day" is on screen | quality |  |
| layout.spec.ts | v1.1: event card, hint and notebook fit (Review Focus 5) › the longest event card (stranger names a holder) still fits | quality |  |
| layout.spec.ts | v1.1: event card, hint and notebook fit (Review Focus 5) › the dialogue with a hint fits and the whisper button is reachable | quality |  |
| layout.spec.ts | v1.1: event card, hint and notebook fit (Review Focus 5) › the notebook, fully written, fits and its Close button is on screen | quality |  |
| layout.spec.ts | v1.1: event card, hint and notebook fit (Review Focus 5) › a Pip-is-ill day fits: seven targets, all big enough | quality |  |
| layout.spec.ts | AC-5: theme assets › fonts and sprites are served locally: no request leaves the app origin | quality |  |
| layout.spec.ts | AC-5: theme assets › portraits and the world canvas use nearest-neighbour scaling (crisp, no smoothing) | quality |  |
| layout.spec.ts | v1.2: the guided path fits › the first-time question fits, both answers big enough to tap | quality |  |
| layout.spec.ts | v1.2: the guided path fits › game 1: the morning card with Wren’s intro, then the pointer prompt, fit | quality |  |
| layout.spec.ts | v1.2: the guided path fits › the guided ending checklist fits | quality |  |
| layout.spec.ts | v1.2: the guided path fits › the full ending with all five checks fits | quality |  |
| layout.spec.ts | v1.3: epilogues, badges and the Journal fit › the ending with a new epilogue and two badges fits | quality |  |
| layout.spec.ts | v1.3: epilogues, badges and the Journal fit › every Journal tab fits, full collection, longest epilogue open | quality |  |
| night-log.spec.ts | AC-4: night battle log (animated, on a fake clock) › hops appear one at a time, in engine order, with the engine text | night |  |
| night-log.spec.ts | AC-4: night battle log (animated, on a fake clock) › meters animate from "before", one hop at a time, to the persisted "after" | night |  |
| night-log.spec.ts | AC-4: night battle log (animated, on a fake clock) › "Show the whole night" reveals every hop at once and removes itself | night |  |
| night-log.spec.ts | AC-4: night battle log (animated, on a fake clock) › "Continue" works mid-log: the next day starts and the night is already saved | night |  |
| night-log.spec.ts | AC-4: every night ends on the engine meters › after each of the 4 nights the labels, the log length and the save all agree | night |  |
| night-log.spec.ts | night log reveals › a hop through the blabbermouth shows its chip once | night |  |
| night-log.spec.ts | night log reveals › an event chip appears only on a hop the event really changed | night |  |
| offline.spec.ts | after the first load a full run is playable with the network off | quality |  |
| offline.spec.ts | the app is installable: manifest and an active service worker | quality |  |
| persistence.spec.ts | AC-6: save and resume › reload on Day 2 (after one full day) resumes Day 2 with the same meters | save |  |
| persistence.spec.ts | AC-6: save and resume › reload mid-night resumes the same night with the completed log and meters | save |  |
| persistence.spec.ts | AC-6: save and resume › a save is written after the whisper and again after the night | save |  |
| persistence.spec.ts | AC-6: save and resume › reload on the ending screen shows the same ending | save |  |
| persistence.spec.ts | AC-6: save and resume › Start over (menu) wipes the save: a reload shows the Title, not the old run | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › not JSON at all: Title with a notice, save cleared, and a new game still starts | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › an old save version: Title with a notice, save cleared, and a new game still starts | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › valid JSON, wrong shape: Title with a notice, save cleared, and a new game still starts | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › a night with no night log: Title with a notice, save cleared, and a new game still starts | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › a doubt value out of range: Title with a notice, save cleared, and a new game still starts | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › a returning v1 player: the old save is dropped with the town-changed notice | save |  |
| persistence.spec.ts | AC-6: a bad save never crashes › a healthy save shows no notice | save |  |
| props.spec.ts | props › each prop button exists, ≥44px, and tapping it does not change the game state | town |  |
| props.spec.ts | props › three fountain taps grant one wish: notebook gains a person; a fourth set grants nothing | town |  |
| props.spec.ts | props › fountain taps while a dialogue is open do not count toward the wish | town |  |
| props.spec.ts | props › a person overlapping a tree still gets the tap | town |  |
| props.spec.ts | props › reduced motion: a tap still answers with a brief glow, then the town is still | town |  |
| props.spec.ts | prop effects (motion on, screenshots) › each prop answers with its own effect | town |  |
| props.spec.ts | prop effects (motion on, screenshots) › a lamp flares on the darkest day (storm) | town |  |
| reduced-motion.spec.ts | reduce › the night jumps to its end state: all rows, final meters, no skip button, no animation | quality |  |
| reduced-motion.spec.ts | reduce › people are at their spots at once and data-stroll is done immediately | quality |  |
| reduced-motion.spec.ts | no preference (control) › the same night animates: rows are animated and it starts empty | quality |  |
| sound.spec.ts | the sound toggle in the menu is remembered across a reload | quality |  |
| sound.spec.ts | a full run with sound on plays to the ending without errors | quality |  |
