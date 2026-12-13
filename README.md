# HAI TI! — The Oshikwanyama Adventure

A static, offline-capable language RPG set in northern Namibia. Five regions connect twelve missions based on the U.S. Peace Corps guide *Hai ti! – A Beginner’s Guide to Oshikwanyama*. Months are a suggested pace. World access follows completed lessons and real conversations, so learners can work at their own speed.

## Play

Open the [GitHub Pages app](https://mswierczok.github.io/hai-ti-the-oshikwanyama-adventure/). Start a lesson from camp or select a mission on the map. Finish each region by speaking with your partner and having them confirm the conversation on the device. Return to the map to open the region’s chest and find equipment for your avatar.

Quick, Standard and Full adventures suggest 15, 30 and 75 minutes. Study and immersion quests have local timers. A chapter exercise session can also complete the study quest. Flashcard and conversation minutes are suggestions. Daily rewards use the device’s local calendar. The weekly challenge uses a Monday-to-Sunday week and counts distinct dates with completed daily quests. An activity reward is recorded once under its activity ID. Each 150 XP unlocks a level.

The illustrated Visto is the in-game guide. “Speak with Visto” prompts and boss battles ask the real partner to speak with the learner in person. Partner confirmation and any written notes are stored on the device. Pronunciation practice uses a voice recording or an attached audio file. Listening questions use model recordings made by the partner. The app does not score accents or infer whether a real conversation happened.

## Install on iPhone

1. Open the published app in Safari and let it finish loading once.
2. Tap **Share**, then **Add to Home Screen**. If Safari offers **Open as Web App**, leave it enabled.
3. Tap **Add** and open HAI TI! from the Home Screen. Open **Profile → Import progress** if you have a backup from another browser or device.

Lessons, the PDF, maps, and recordings stored in the installed app work offline after the first successful load. The Storytelling Village links to external music, video, and illustrated stories that require a connection. Some music providers may limit full playback by location or account. The track links have free previews where the provider supplies one.

## Run locally

Requires Python 3 for the local server and Node.js 20+ for the tests. The browser app has no package or build dependencies.

```sh
python3 -m http.server 3000
npm test
```

Open `http://localhost:3000`. Use localhost or HTTPS for the service worker and microphone. Progress and settings use localStorage. Audio blobs use IndexedDB. Export a JSON backup from Profile to move both. Clearing site data removes device-local progress.

GitHub Pages publishes the root directory of `main` using **Deploy from a branch**. The `Check HAI TI!` workflow runs the tests on pushes to `main` and on pull requests. All runtime files use project-relative paths. After changing runtime files, regenerate the versioned precache with `python3 scripts/build_worker.py` and commit the updated `sw.js`.

## Sources and assets

- **Curriculum.** The supplied Peace Corps PDF is under `data/curriculum/`. In-app source citations use its printed page numbers. PDF links use the physical PDF page index. The displayed extracts retain the source text and layout. Refer to the PDFs for original illustrations and table formatting. Exercises reuse source entries. Partner prompts are original English instructions. The source distinguishes the two speakers’ varieties in Chapter 12.
- **Immersion.** Track names, creators and individual links come from Apple’s public music catalog. The catalog does not identify track-level language variety or subtitle availability. Story titles, writers, language labels, levels and links come from the individual Storybooks Namibia pages. Storybooks Namibia stories link to their original pages and carry the listed authors, illustrators, translators, levels, and licenses. Their publisher lists no Oshikwanyama audio, so learners can attach personal readings. Only Attribution-licensed cover illustrations appear in the app. Shiludede Shohamba has an official National Theatre of Namibia audio recording. Its supplied YouTube link could not be tested. The 20 NamToons titles use labeled YouTube searches pending verification. Tambula episode 4 requires a sign-in. The Jesus Film Project links were matched to its Kwanyama catalog and checked using the publisher’s stream manifests. The religious film and episodes can be hidden from the village.
- **Artwork.** The savanna JPG is the exact image embedded in the supplied HTML. The character artwork in the chat was available as a visual input. The supplied files contained no separate character-sheet file. `assets/characters/visto/reference-derived.png` is a visual derivative generated from the sheet. The production assets are transparent PNGs processed from that derivative. The map tiles, icons, and reward chime are original files generated by `scripts/draw_assets.py`. The two art-generation scripts use Pillow.
- **Fonts.** DM Sans, Space Mono and Press Start 2P are locally bundled under the SIL Open Font License. License files are under `assets/fonts/`.

## Storytelling Village progress

The village records completions only after manual confirmation. A repeat increments the watch, read, or listen count without awarding the completion XP again. Each eligible five-day challenge awards 20 XP on each of five local calendar days. Film timecodes and comprehension are entered by the learner. Series rewards count the verified episode listings.

Existing backups keep their version, activity IDs, and earned XP. The first reload adds empty village tracking fields if they're missing. New backups include favourites, notes, session and challenge progress, media vocabulary, and attached audio. Your partner can confirm a translation or variety on your device.

## Verification

`npm test` covers one-time XP credit, level thresholds, all five region gates, local dates and weeks, streaks, spaced repetition, corpus coverage and backup validation. Browser checks use Chromium at desktop and iPhone-sized viewports.
