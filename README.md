# Atlantees

An Android-first Expo SDK 58 game studio. Describe a game, pick 2D or 3D and a visual style, then generate a playable campaign. The designer runs on your computer. The phone renders games locally.

## Test on this computer

The dependencies in this workspace are installed. Open PowerShell in the project folder.

```powershell
Set-Location -LiteralPath 'D:\New folder\Atlantees'
npm.cmd run preview
```

Open [the browser preview](http://127.0.0.1:4173). If it is already running, just open the link. This preview serves the exported web app and designer together on loopback. Stop a terminal session with Ctrl+C. After modifying the UI, run `npm.cmd run export:web` before restarting the preview.

## Enable Groq

1. Create a key in [Groq Console](https://console.groq.com/keys).
2. Edit `server/.env` locally. Set `GROQ_API_KEY=your_key_here` and keep `PROVIDERS=auto`. The default model is `openai/gpt-oss-20b` using [strict structured output](https://console.groq.com/docs/structured-outputs). Keep the key out of client files and screenshots.
3. Save and refresh the app to check the top indicator. The server reads the file each time it generates. System environment variables override the file. The game detail screen shows the provider actually used. A quota error, malformed response or repeated concept can trigger the built-in designer and a warning.

With no key, the server uses keyword matching, original story templates and procedural layouts. It cannot interpret arbitrary custom instructions. You can select `PROVIDERS=ollama` with a running local model, or configure an ordered list such as `groq,ollama,gemini`. Set the corresponding entries in `server/.env`. Choose only providers you intend to use. Hosted services receive your prompts, design context, and titles and attributes from recent games. Usage limits and costs depend on the providers and accounts.

## Test on an Android phone

1. Connect phone and computer to the same trusted private Wi-Fi. Install an Expo Go build compatible with SDK 58. If you need a matching Android client, use [Expo Go downloads](https://expo.dev/go).
2. In the project folder run `npm.cmd run demo`. It starts FastAPI on port 8000 and Expo on the LAN. Allow private network access if Windows asks. Keep this terminal open.
3. Scan the terminal QR code from Expo Go. If the app shows Offline, open Settings in the top right and use your computer’s Wi-Fi IPv4 address from `ipconfig`, for example `http://192.168.1.42:8000`. Open that address with `/health` on the phone to check connectivity. An Android emulator can use `http://10.0.2.2:8000`.
4. Play a game once to cache its player, then stop the designer and reopen it from Library. Expo Go still needs Metro to cold-start the development app. Test a full offline cold start in an installed release. Progress saves at the level boundary. Exiting mid-level restarts that level.

Use only on a trusted LAN. The development API allows unencrypted LAN HTTP and has no authentication or per-user quotas. Anyone who can reach it could spend the configured provider quota. Keep it off the public internet. Libraries are per device or browser. The server has one shared recent-design history and stores the designs for editing in `server/games.sqlite`. Deleting that file removes the server’s version history.

## Playtest

| Selection | Prompt | What to try |
| --- | --- | --- |
| 3D · Low poly | Let me build my own city, complete tasks, rank up and unlock land for new businesses. | Build two houses, one shop and a park. Claim the promotion to expand. |
| 2D · Cinematic | A side-view martial arts duel at a sunset temple. Give me sword attacks, blocks and kicks. | Close the gap with A/D. Press J to strike or K to kick. Hold L to block when the rival signals an attack with !. |
| 2D · Fantasy | A numbered underwater treasure puzzle in a lost coral city. Level 2 has a secret passage. | Follow the numbers, dodge red pulses, enter the portal. In an any-order chapter, collect the gems in any sequence. |
| 2D · Cartoon | A fox platformer in a forest. Collect every ember. | Move left and right. Tap jump twice. Sprint chapters make relics optional. |
| 2D · Pixel art | Defend a neon city against waves of robots. Give me burst fire. | Hold Fire and dodge. Aim follows the closest enemy. |
| 3D · Cinematic | Race a hovercraft through a rainy neon city. Level 2 is a precision run. | Change lanes and jump red barriers. Reach the quota before the finish. |

Use the touchscreen or arrow keys and Space. Pause in the top right to review the goal or exit. Win a level, reopen Library and check the score. Try “Make level 2 harder and turn it into a rainy night” under Edit game. Confirm the prior version remains playable. Add a surprise level and enter it to reveal the chapter. Surprise me creates a new concept using the selected dimension, style, environment and level count and ignores the typed prompt.

For fighting, select **Sunfall Duel** under Try a prompt, or enter a one-on-one fighting description. References to martial arts games guide the gameplay. Characters and arenas are original. The designer locks explicit genre requests before asking a provider, checks the returned mode, and uses a matching local layout if necessary. All six modes support both dimensions. 3D uses WebGL for the characters and playfield, including a perspective camera in duels and races and an angled orthographic camera in puzzles, platformers, arenas and city building. If WebGL is unavailable, the player explains how to enable it and preserves the 3D selection. Convert an older save by selecting **Edit game**, entering “Turn this into a martial arts duel with swords”, and choosing **Create version**. The original remains playable.

### Gameplay and city building

**Auto** matches the action in the prompt to supported gameplay. For example, building a city selects city management while racing through a city selects racing. If the designer cannot match a creation request, your description stays in the editor. Pick a mode under **Gameplay** to lock it, or describe what the player does. **Surprise me** can choose freely when gameplay is set to Auto. Groq can write the setting and narrative within a mode. The player implements the rules and cannot synthesize a new genre from scratch.

Choose **City Charter** or write your own city-building idea. To convert an earlier maze, open it in Library, use **Edit game**, enter “Turn this into a city builder with tasks, promotions, businesses and land expansion” and select **Create version**.

- Select a building and tap a plot. Drag to pan, rotate to see behind towers and use the zoom controls on larger maps. On small screens swipe the bottom toolbar for more buildings. **Clear** gives a full refund.
- Each house adds four residents. **Next day** pays a base income plus earnings from businesses. A road directly beside a business earns an extra $10 per day for that connection.
- Meet all three council goals and claim your promotion. Each new rank expands the grid, adds funds and keeps your buildings. The first three promotions unlock workshops and apartments, offices, then hotels. Continue in free build after the final promotion. Extending the game adds another charter.
- Your city saves in the Library after each action. A standalone example has its own browser save. Run `node scripts/pack-city.mjs` after exporting web to build a fresh example at `artifacts/City.html` and `dist/web/city.html`. Each new example has its own save ID.

### Check your visual choices

1. Choose **3D**, **Low poly**, and **Forest**. Pick **Sunfall Duel**. Sample prompts change only the text. A manual environment overrides a conflicting location in the prompt for every level. **Auto** allows a different setting per level, for example “A forest duel. Level 2 in the desert. Level 3 in the mountains.”
2. Generate the game and play it. The forest arena should show faceted trees and animated 3D fighters.
3. Pause, exit and open **Change visuals**. Choose **2D**, **Pixel art** and **Neon city**, then **Save visual version**. This keeps the story, layouts and progress and saves a separate copy without calling Groq. **Auto** here keeps existing locations unless a new location is specified. Use **Edit game** if the storyline also needs to change.
4. Play again and check the pixel skyline and 2D fighters. Reload **Library** to see both versions. For older games that opened in the wrong dimension, change visuals the same way.

## What varies

- From one to eight initial levels and up to twelve with extra surprise chapters. The supported rules include ordered or open collection, platform traversal, combat waves, lane racing, timers, extra hearts, haste and chapter-specific variations. The secret flag creates a return shortcut for relic hunts and a health bonus in the other modes.
- Groq writes a premise, cast, chapter beats, rewards and ending. The player includes 42 illustrated backdrops across six environments and seven styles. Styles also affect rendering, shapes, materials and effects. Custom matches prompt keywords to the built-in art sets and palettes such as monochrome, gold, icy blue or pink. The setting thumbnails preview the base artwork. Weather and color grading apply during play. There is no arbitrary model synthesis, photoreal character pipeline or licensed franchise library.
- New designs are compared against 32 recent entries using title, story vocabulary, mode, environment, rule combinations and chapter sequence. The designer retries similar pitches. The local generator ranks 48 candidates. Layout fingerprints and new seeds discourage duplicates. Reusing a request ID returns the cached result. This is a heuristic for variety, with no guarantee of worldwide uniqueness.
- No user or model code runs. FastAPI validates typed data before building levels. Flood fill checks maze connectivity, jump bounds constrain gaps and each race segment has a clear lane reachable from the preceding one. These checks cover geometry. Dynamic difficulty still needs human playtesting.

## Development

For a clean checkout use Node 22.23 or a compatible newer release and Python 3.11. Run from PowerShell with the Windows Python installation selected.

```powershell
npm.cmd ci
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r server/requirements.txt
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
npm.cmd run engine
npm.cmd run export:web
npm.cmd run preview
```

If the Python launcher has no registered installation, substitute the full path to Python 3.11 for `py -3.11`. The Vite build packs both engines and original art into a self-contained HTML asset for Expo FileSystem and WebView. A cold engine build can take several minutes. The demo and export commands check whether a rebuild is needed.

- `npm.cmd run check` checks TypeScript. `npm.cmd test` uses isolated SQLite databases and mocks Groq.
- `npm.cmd run smoke` tests the browser in locally installed Chrome. Run it with a no-key preview, as it creates real games and can otherwise use quota. Screenshots go to `artifacts/`.
- With the preview running, `node scripts/city-smoke.mjs` tests a free-form city description, gameplay override, building, roads, refunds, promotions, land expansion and reload in desktop 3D and phone-sized 2D using local designs.
- `node scripts/visual-smoke.mjs` checks both renderers across the other five modes and all style options in Chrome. It writes a duel comparison to `artifacts/styles.png`. The first two rows show 3D, followed by two rows of 2D. Each pair of rows shows Cinematic, Pixel art, Cartoon, Low poly, Fantasy, Stylized, Realistic and Custom in reading order.
- Run `node scripts/selection-smoke.mjs` to check visual choices, versioning and library persistence through the browser UI. Both visual tests use an isolated local designer and avoid Groq requests.
- `node scripts/duel-smoke.mjs` tests sword and unarmed combat, blocking, winning and browser message handling with WebGL disabled. It uses the preview on port 4173 and local test designs without cloud requests. It also checks that launching a 3D save in that browser reports the WebGL issue. Run `node scripts/duel-smoke.mjs --3d` to test combat with WebGL enabled.
- `npm.cmd run export:android` creates the Expo JavaScript bundle and packaged assets, not an APK. For a local native build install Android Studio, its Android SDK, and a compatible JDK. Run `npm.cmd run engine`, `npx.cmd expo prebuild --platform android`, then `npx.cmd expo run:android --variant release` with a connected phone. Run the designer separately with `npm.cmd run api` and configure its LAN address in Settings.
- Source layout includes `App.tsx` and `app/` for Expo, `server/` for FastAPI, and `engine/` for the Phaser and Babylon.js runtime. Generated HTML, build outputs, local secrets, scores and server databases are excluded from Git.

## Assets and licensing

The illustrated landscapes and style tiles were generated for Atlantees. Character poses, stage geometry, lighting and the hovercraft are produced in code. The app uses Manrope and Space Grotesk from the Expo Google Fonts packages, Lucide icons, Phaser and Babylon.js. See the installed packages for their licenses and retain required notices when distributing builds. No third-party music, game characters or external game asset streams are included.
