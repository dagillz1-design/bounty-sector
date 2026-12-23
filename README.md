# Star Wars: Bounty Sector

The deployed game source is in [sites/syndicate](sites/syndicate). Start there for new changes. The root preserves the parallel development workspace, including its copy of the app, older tests and balance reports. Edits in one copy do not automatically update the other.

## Run the game

Use Node.js 24 and npm.

```sh
cd sites/syndicate
npm ci
npm run dev
```

Run the rules tests and production build from the same directory.

```sh
node --test *.test.mjs qa65/*.test.mjs
npm run build
```

## Handoff notes

- [Live game](https://outer-rim-syndicate-codex.dagillz1.chatgpt.site) runs on ChatGPT Sites. Publishing there is separate from pushing this repository.
- The last deployed game revision at import was 4db0d71. Earlier commits in this history have the game at the repository root.
- [Opening crawl](sites/syndicate/src/OpeningCrawl.tsx) plays the [game cut](sites/syndicate/public/lawless-horizon.mp3) of [Lawless Horizon](attachments/lawless_horizon%20_1_.mp3). Chapter I is The First Contract.
- Hero saves are local to the browser and origin. Preserve compatibility with existing save keys. Use Settings to export and import a save between origins.
- [Max-out audit](maxout-audit/README.md) includes the 100-run simulation, results and reproduction notes. [Phase 10](PHASE_10.md) addresses the combat, loot and progression findings in this repository. The live game has not been republished with it.
- Historical deployment archives are in sites/. Original uploads and generated art are in attachments/ and generated_images/.
