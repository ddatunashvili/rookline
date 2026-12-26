# Rookline

Learn openings, gambits and tactics on a local chessboard, play Stockfish and review your games. Training works offline.

**[Download Rookline for Windows x64](https://github.com/ddatunashvili/rookline/releases/latest)** and run the Rookline Setup executable. Windows may show an unknown publisher warning because the installer has no Authenticode certificate.

![Rookline teaching the King's Gambit](docs/rookline.png)

## Automatic updates

Installed copies check GitHub Releases at launch and every six hours. Rookline verifies a signed release manifest, downloads the new installer in the background and checks its SHA-512 digest. It installs when you close the app. Use **Updates** in the sidebar to check manually or restart when ready. Update checks send no games, positions or training records. If offline, keep playing and check again later.

## Training

- **Openings** covers 12 main lines for both sides. Use the banner to switch openings. Prev, Next, the left and right arrows, Home and End navigate recorded moves across lessons, games, review and puzzles.
- **Gambit lab** compares 16 gambits and five experimental ideas. These are Rookline study names for variations on existing openings. Historical novelty is unverified. Select a row to see the exact move order, win, draw and loss counts, and a depth-17 Stockfish continuation. Engine numbers in this tab favor the side offering the gambit when positive. The ordinary board bar always favors White when positive.
- **Gambits** — Click the landscape banner to choose a line. Use the color switch to train either side. Click a piece and its destination or drag it. Right-click a square to circle it, right-drag for an arrow and left-click to clear annotations. The board flip button changes the view only.
- **Learn** follows a specific historical line. Traps open on the attacking side. Switching to the defender gives you an escape at the critical position. An engine preference can differ. **Drill** hides the answer and tests recall. Completing a lesson adds that side of the line to the review queue. Unassisted drills repeat in 1, 3, 7, 14, 30 and then 60 days. The first hint or miss immediately schedules another review in 10 minutes. A clean early practice counts toward the daily goal and keeps the existing review date.
- **Tactics** uses 6,000 unique puzzles. The app plays the setup move and expects the stored solution, accepting alternative immediate checkmates. It samples from 25 nearby ratings and avoids recent positions. Rating starts at 1200 with an Elo-style update (K of 32). A hint, skip or incorrect attempt counts once as a miss. Personal puzzles are unrated.
- **Play** starts at skill 6 of 20. Use New game for color, skill, a gambit and starting ply, or a custom opening in PGN. Take back returns to your previous turn. Play from here starts a game from a lesson position. Queue one premove while Stockfish thinks. Escape or right-click cancels it. The move only executes if legal after the reply.
- **Game review** reads one PGN main line at a time, including a FEN start. Select a move, then Best to see the alternative. Save puzzle creates a one-move exercise from its starting position. Evaluations are for White, capped for grading at 14 pawns on either side. Losses of 0.45, 0.90 and 2 pawns mark inaccuracies, mistakes and blunders. Short searches are approximate and can miss stronger lines.
- **Progress** stores results, schedules and personal positions in local app storage on this Windows account. The daily plan is a lesson, an unassisted drill and three first-try solves. My games retains the latest 100 played or imported games locally, including selected PGN player names and main lines. Raw PGN text is not archived.

**Ask Claude** in Game review optionally sends the selected position, played move and Stockfish analysis via the installed Claude CLI. This can require network access and use paid account capacity. No automatic calls are made. Tests simulate the model response.

Only positions on Rookline’s own board go to the bundled local UCI process. There is no integration with a browser, live site or screen reader. Stockfish runs one search at a time with one thread and 32 MB hash. The Windows launcher limits processor affinity to at most 65% of logical processors on this machine, uses below-normal priority and limits Go build parallelism. Other programs contribute independently to system-wide CPU use.

## Development

On Windows x64 with Node 22, run `npm ci` and `npm start`. The first run downloads the pinned official Stockfish archive and checks its SHA-256 digest if engine/stockfish.exe is absent. Development copies leave your checkout untouched by automatic updates.

### Windows releases

1. Bump the package and lockfile version, then run `npm test` and `npm run dist`. This builds the per-user NSIS installer and the matching Stockfish source bundle. Packaging always uses the verified upstream engine.
2. On the release maintainer's Windows account, run `npm run sign:update`. The private ECDSA key stays in the Windows key store. The pinned public key in release-public.json authenticates the version and installer hash. Keep access to the signing account for future releases. Losing this key requires a manual reinstall to trust a new key.
3. Create a stable GitHub release tagged `v<version>` from the tested commit. Attach only the setup executable, its .blockmap, signed latest.yml and Stockfish-17-source.zip from release. Publish them together. Run `release\win-unpacked\Rookline.exe --verify-release` to check the packaged board, engine and published manifest.

Forks should configure their own app ID and GitHub publisher before distributing builds. To establish a separate signing identity in a fork, remove the upstream public key file there and run `tools\sign.ps1 -Initialize` once under a different Windows account before building.

## Verification

`npm run build` checks TypeScript and bundles the UI. `npm test` also checks every opening move and engine suggestion, replays all puzzle solutions and tests mouse interactions, training, engine play, PGN review and progress in a hidden Electron window with an isolated in-memory session. Its snapshots in dist show only the test window.

The generated data is included. To regenerate, use Python with python-chess and zstandard from the project root under the same Windows priority and affinity limits. Run scripts sequentially.

- `python tools/openings.py` parses the authored repertoire and analyzes each unique position at depth 11 with Stockfish 17. The checks in data/openings.json contain the White score and best reply before the first move and after each ply.
- `python tools/puzzles.py` streams a quality-filtered subset of the [Lichess puzzle database](https://database.lichess.org/#puzzles) and checks every move and tagged mate. Regenerating against another monthly release can change the sample.

Run `python tools/sample.py` after the build to stream the [November 2026 rated standard Lichess database](https://database.lichess.org/) into an anonymized cache of the first million game results with moves. Then run `python tools/rank.py --engine` followed by `python tools/rank.py` to generate data/rankings.json. This sequential sample includes all ratings. Matches require the exact opening sequence through the offer, including declined lines. A game can match more than one gambit. For each time control we divide wins by all matches including draws, from the offering side. Fewer than 200 results are left unranked. These descriptive rates do not control for rating or prove an opening advantage.

## Credits and licenses

- The installer bundles the unmodified [Stockfish 17 Windows x86-64 engine](https://github.com/official-stockfish/Stockfish/releases/tag/sf_17), © Stockfish developers, GNU GPL version 3. See licenses/GPL-3.txt and licenses/Stockfish-AUTHORS. Each [release](https://github.com/ddatunashvili/rookline/releases) includes Stockfish-17-source.zip with the corresponding source, Makefile and both embedded NNUE networks. Build from src with MinGW and `make -j1 build ARCH=x86-64 COMP=mingw`.
- The 12 unmodified chess piece SVGs are by Colin M. L. Burnett from the [Lichess Cburnett set](https://github.com/lichess-org/lila/tree/master/public/piece/cburnett) under [GPL version 2 or later](https://github.com/lichess-org/lila/blob/master/COPYING.md). GPL version 3 is included here. The Rookline mark and landscape are original.
- The Lichess data is [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The original wooden move and capture effects in assets were generated with Sound, trimmed, filtered and mixed for Rookline. These effects are also dedicated to the public domain under CC0.
- Local notices for chess.js, React, React DOM, Lucide, Inter and Manrope are in licenses. Electron ships its own license and third-party notices in node_modules/electron/dist.
