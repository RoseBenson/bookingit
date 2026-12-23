# Booking It

**Play it now: https://rosebenson.github.io/bookingit/**

**What it is.** A cosy idle game about reviving an abandoned library. It is quick to pick up, rewards short visits and keeps going while you are away. It also shows how a game with codes, crates, daily rewards and seasonal events can be built to run entirely in the browser, with no account and no server. Progress saves on your own device.

A library-arcade idle game (neon-lit, with Light, Dark and High contrast themes) with the hooks of a Roblox "codes" game. You inherit a hundred-year-empty library: read pages, hire staff, open crates to collect books, redeem codes, and catch the seasonal festivals. It plays in your browser, has no accounts, and saves on your own device.

## How to play

- **Read pages.** Tap the tome to earn pages. Pages are your money.
- **Hire staff.** Apprentice Scribes, Night Readers, Secret Societies and more earn pages every second, even while you're away. Each role doubles at 10, 25, 50, 100 and 200 owned.
- **Collect books.** Open crates to find 24 books across four rarities. Every book adds a permanent bonus to all pages.
- **Redeem codes.** Free gems, boosts and pages. Some are active, some have expired, and a few secret ones are unlocked by achievements.
- **Publish a New Edition.** After a million pages in one run, start over for a permanent bonus. Your books, gems and achievements are kept.
- **A guide for new players.** A welcome screen explains the game, a "Your next step" card walks you through the first minutes, a short spotlight tour points out the tome, your next step, the menu and quests, and the ? button opens the full guide (and the tour again).

## Things that happen in real time

The game follows your own clock and calendar, so it feels alive without a server.

- **Reading Rush.** For the first 5 minutes of every hour, all pages are doubled.
- **Seasonal festivals.** Seven festivals repeat every year (Winter Reading, Love Stories, Spring Book Fair, Summer Reading, Back to School, Spooky Season, Cozy Month). While one runs it adds a pages bonus, a festival currency, a daily gift, an exclusive code, and four limited books that can only be bought during the festival and keep their bonus forever.
- **Weekly library event.** A new goal every Monday (read pages, hire staff, open crates, or time in the library) with three milestones. The last pays 60 gems and a free Gilded Reliquary.
- **Installable and offline.** A web app manifest and a small service worker let visitors add the game to a home screen or desktop, and it opens without a connection after the first visit. Settings has an Install button, with instructions on iPhone.
- **Shelves.** 44 books to collect, grouped into eleven themed shelves of four. Completing a shelf adds a permanent pages bonus (+6%, or +15% for the Legendary shelf).
- **A story.** Sixteen chapters (two books) about the Hollow Archive, its ghost-librarian Wren and the Society of Closed Books. Chapters open as lifetime pages grow and pay gems when read.
- **Daily quests.** Three small goals that change at midnight, with a bonus for finishing all three. A "Coming up" list shows the next Reading Rush, daily reset, weekly event and festival, and the tab title flags rewards that are waiting.
- **Daily rewards** on a seven-day streak, and offline earnings at half speed for up to two hours.

Preview a festival or the Rush with a link: add `?event=spooky` (or `winter`, `love`, `spring`, `summer`, `school`, `cozy`) and/or `?rush=1` to the address.

## Sound moods

Ambient sound is generated live in the browser with the Web Audio API, so there are no audio files. It is off until you turn it on (the music button in the header, or the option on the welcome screen). Eleven moods crossfade into each other:

- **By the hour (Auto):** First Light, Reading Room, By the Fire, Midnight Stacks.
- **By festival (Auto):** each of the seven festivals has its own sound, such as icy bells for Winter, creaks and whispers for Spooky Season, and rain for Cozy Month.
- **Your pick:** choose any mood, and the volume, in Settings. The Reading Rush adds a gentle pulse, and sound pauses when the tab is hidden.

## Develop

```
npm install
npm run dev      # start the game locally
npm test         # run the game-rules tests (51)
npm run build    # type-check and build for production
```

The rules are plain functions with no interface code in `src/game/engine.ts`, and the festival calendar is in `src/game/events.ts`. Both are covered by `scripts/test-logic.mjs`, including festivals that span the new year and the hourly Rush. Content (staff, books, codes, achievements) is in `src/game/data.ts`, so adding a code, book or festival is a small edit.

## Deploy

`.github/workflows/deploy.yml` runs the tests, builds, and publishes to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**.

## Notes

The game opens in the Light theme for everyone; the Light / Dark switch sits in the header, and High contrast and a Motion setting are in Settings. These choices are kept under their own `bookingit.theme` key, separate from the game save.

Fonts are bundled, so the game makes no requests to third parties. Sound effects and ambient sound are generated in the browser. Booking It is a free fan-made game and is not affiliated with Roblox.

## More from this collection

- [Education technology solutions](https://github.com/RoseBenson/edtech-solutions): tools for teachers and young learners, covering lesson planning, marking, reading and quiz games.
- [App showcase](https://github.com/RoseBenson/app-showcase): web apps for planning, decisions, compliance, health information, creativity and play.
