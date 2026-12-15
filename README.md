# vivekchdry.github.io

The portfolio of **Vivek Choudhary**, game engineer (Unity & C#). Live at **https://vivekchdry.github.io**.

It runs on **[game-dev-portfolio](https://github.com/vivekchdry/game-dev-portfolio)**, my open-source portfolio template for game developers: a 3D holographic player card in Three.js, a neon game-HUD theme, GSAP scroll motion and a GitHub Actions deploy, all driven by one JSON file.

## How it's built

- `content/site.json`: every word on the page
- `content/assets/`: photo, CV, game images and clips
- `src/` and `scripts/`: the engine, kept in sync with the template
- Every push to `main` builds the site and publishes it to GitHub Pages.

```bash
npm install
npm run build
npm run serve   # http://localhost:5175
```

## Want a site like this?

Use the template, not this repo: **[game-dev-portfolio](https://github.com/vivekchdry/game-dev-portfolio)**. It comes with sample content you replace with your own.

## License

The code is MIT-licensed through the template. **The content of this repo (text, photo, CV, résumé, screenshots, clips and game images) is © Vivek Choudhary, all rights reserved.** Please don't reuse it.
