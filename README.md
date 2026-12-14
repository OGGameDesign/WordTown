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
| Town Hall | Mayor Bramble (hedgehog) | Today's errands; town projects (coming) |
| Posy's Florist | Posy (rabbit) | Karma Garden wheel: 3 rounds grow a flower; tools style it for the day's order |
| Honey's Bakery | Honey (bear) | Hive: 7 letters, centre letter required; reach Golden |
| Daily Quill, Teahouse, Community Garden | Quill, Saffron, Moss | lots marked "Coming soon" |

## Word lists
`public/words.txt` is built by `npm run words` from three lists placed in `raw/` (not committed):

    curl -L -o raw/enable.txt  https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt
    curl -L -o raw/freq.txt    https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt
    curl -L -o raw/web20k.txt  https://raw.githubusercontent.com/first20hours/google-10000-english/master/20k.txt
    curl -L -o raw/bad.txt     https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en

Every ENABLE word is accepted. UPPERCASE lines are "common" (frequent in both the subtitle and web lists):
only those are ever required, roots or targets.
