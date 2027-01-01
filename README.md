# TrixxLab

[![A late night in the pixel art lab](public/partage.jpg)](https://trixxlab.github.io/)

[Enter the lab](https://trixxlab.github.io/) · [Open the full scene](https://trixxlab.github.io/#scene) · [Follow on X](https://x.com/Trixxlab)

Explore indie games, creative tools and animation from [TrixxLab](https://github.com/trixxlab). Open a monitor to explore a project, talk to the holographic wolf or look for secrets around the desk.

Select the speaker to hear *Pixel Drift* on loop. The arrow next to it opens separate music and sound effect controls. Tap the wolf to say hello or the moon to hear it howl. Audio pauses when you leave the tab.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Run `npm test` to check GitHub synchronization, the character animation and the puzzles. Run `npm run build` and `npm run preview` to inspect the static site. Run `npm run test:ui` after building to exercise the desktop and mobile layouts with Playwright.

## Publishing

[GitHub Actions](.github/workflows/pages.yml) refreshes the public project data, tests the site, generates the HTML pages and social previews, then publishes only `dist/` to GitHub Pages. It runs on pushes to `main`, every six hours and on manual dispatch. The workflow token stays in the build job.

Open tabs also check GitHub every four minutes while visible. If GitHub is unavailable, the portfolio keeps its last successful results. The lab's own repository is excluded from the showcase. Run `npm run sync` to refresh the development snapshot.

## Credits

The project galleries include material from [Furious Toaster](https://github.com/trixxlab/furious-toaster), [Larsen](https://github.com/trixxlab/Larsen), [Quackstage](https://github.com/trixxlab/quackstage) and [The Last Light](https://github.com/trixxlab/last-light-engine). The lab uses Inter, Space Grotesk, IBM Plex Mono, Jersey 10, Lucide and GitHub Octicons. The downloadable sprite pack includes its own license.

The background loop is an edit of *Pixel Drift* supplied by TrixxLab. The wolf greeting and howl were made with Sound. The lab, interface and puzzle effects use Web Audio.
