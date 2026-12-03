# Bookworm Tycoon

A cozy library tycoon in the style of Roblox "codes" games. Click the book, hire helpers, collect books from crates, and redeem codes for rewards. It runs entirely in your browser and saves your progress on your own device.

## How to play

- **Read pages.** Click or tap the big book to earn pages.
- **Hire helpers.** Spend pages on Bookworms, Page Turners, Librarians and more. They earn pages for you, and each one doubles in power at 10, 25, 50, 100 and 200 owned.
- **Collect books.** Open crates to find 24 books across four rarities. Every book adds a permanent bonus, and duplicates make it stronger.
- **Redeem codes.** Type codes in the Codes tab for free pages, gems and boosts. Some are active, some have expired, and a few secret ones are revealed by achievements.
- **Claim daily rewards** on a seven-day streak, and unlock achievements for gems.
- **Publish a New Edition.** Once you have earned a million pages, start over for a permanent bonus to everything. Your books, gems and achievements are kept.
- **Keep earning while away.** Your library keeps reading at half speed for up to two hours.

## Develop

```
npm install
npm run dev      # start the game locally
npm test         # run the game-rules tests
npm run build    # type-check and build for production
```

The game rules live in `src/game/engine.ts` as plain functions with no interface code, and are covered by the tests in `scripts/test-logic.mjs`. Content (helpers, books, codes, achievements) is in `src/game/data.ts`, so adding a new code or book is a small edit.

## Deploy

`.github/workflows/deploy.yml` runs the tests, builds, and publishes to GitHub Pages on every push to `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**.

## Notes

Fonts are bundled, so the game makes no requests to third parties. Sound effects are generated in the browser. Bookworm Tycoon is a free fan-made game and is not affiliated with Roblox.
