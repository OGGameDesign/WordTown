# Word Town

A cozy isometric town whose villagers need your help with words. Every day each shop has a new puzzle; what
you earn funds permanent improvements to the town.

Plan: see the "Build order" in the project plan. Done so far: **Milestone 1** (town, villagers, camera, save)
and **Milestone 2** (shared letter wheel, Florist, Bakery). Next: daily quest board, town projects, unlocks.

## Run
    npm install
    npm run dev          # http://localhost:5173
    npm test             # a year of generated puzzles must meet their rules

Debug URL params: `?date=2027-04-20` pretends it is another day (season, puzzles, streak);
`?hour=21` sets the time of day. In dev, `wt` in the console has `enter("bakery")`, the save `S`, and the generators.

## Places
| Place | Keeper | Puzzle |
|---|---|---|
| Main menu | | Painted title screen (`src/menu`) |
| Story quests | Juniper, Rosie, Posy | `src/quests/story.ts`: bridge, lattes (3 parts), lost flowers (2), find Biscuit (2) |
| Inky’s crossword | Inky (cat) | Daily: a generated 7-letter crossword; words using the golden middle letter score double |
| Town Hall | Mayor Rowan | Today's errands; town projects (coming) |
| Posy's Florist | Posy (rabbit) | three wheels in a row grow a flower; then style it for the day's order |
| Honey's Bakery | Honey (bear) | Honeycomb: 7 letters, centre letter required, letters repeat; fill three stars |
| Daily Quill, Teahouse, Community Garden | Quill, Saffron, Moss | lots marked "Coming soon" |

## Quests
The town is the hub: villagers with a puzzle glow (gold = story, pink = daily). `src/quests/daily.ts` opens one daily quest a
day, and finishing it unlocks the other two. All wheel puzzles are data in `src/places/level/levels.ts`, in three kinds: list,
orders (one word per clue) and grid (crossword). A list with `chains` is a growing-words level (Posy): each word adds one
letter, and `garden.ts` draws the flowers. `src/places/level/scenes.ts` draws the picture beside the wheel.
In dev, `wt.play("lattes")` opens any level. **Solve (debug)** in any puzzle's gear menu plays it to the end; it shows in every build, so take it
out of `settings()` in `level.ts` before release.

## After the storm
Each finished daily puzzle restores the next thing in `src/quests/restore.ts`, for good; until then its spot shows debris.
The bridge has its own puzzle, and nobody can cross until it is mended.

A new game opens with `src/town/storm.ts`: the whole town in the storm, then what was left, then the
villagers running out to see it (their lines are `CHATTER` in that file). Every frame is drawn from the real town
(`Town.picture`), so they follow the season and any change to the map. `wt.opening()` replays it in dev. Settings (the gear on the
main menu) can reset all progress; anything kept in memory between screens must also be cleared in `restart()` in `src/main.ts`.

## Music
`src/ui/music.ts` loops `public/audio/town.mp3` on every screen after the first tap (browsers allow nothing sooner). The round note button
mutes it, separately from the Sound setting, which covers the effects, thunder and `rain.mp3`.

## Art
`public/art` is cut from the reference paintings. `src/town/ink.ts` puts the same ink outline on everything drawn in code.
Cast: painted people and animals (`public/art/cast`: `id.png` walks on the map, `id-face.jpg` talks) alongside drawn ones.

## Word lists
`public/words.txt` is built by `npm run words` from three lists placed in `raw/` (not committed):

    curl -L -o raw/enable.txt  https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt
    curl -L -o raw/freq.txt    https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt
    curl -L -o raw/web20k.txt  https://raw.githubusercontent.com/first20hours/google-10000-english/master/20k.txt
    curl -L -o raw/bad.txt     https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en

Every ENABLE word is accepted. UPPERCASE lines are "common" (frequent in both the subtitle and web lists):
only those are ever required, roots or targets.

The title screen moves: `src/menu/living.ts` is a shader that bends parts of `title.jpg` (heads, blinks, river, logo glow). Its
positions and `title-mask.png` are tied to that exact picture, so redo them if the painting changes.

Every puzzle, Honey's and Posy's included, plays in the one screen in `src/places/level/level.ts`; a new game should be a new
`kind` there, plus an entry in `src/ui/games.ts` (the name, icon and summary shown wherever a quest is offered).
