# TypeStamp

A browser-based text stamp maker for creating custom Slack emoji. Turn any text into a static PNG or an animated scrolling GIF, with custom colors, fonts, and layout — all client-side, no upload required.

**Live demo:** https://ytmknd.github.io/TypeStamp

## Features

- **Two layout modes** — auto grid (arranges characters into a near-square grid) or manual (follow your own line breaks)
- **Custom colors** — pick text and background colors, with an optional transparent background
- **Font choices** — bold gothic, standard gothic, serif/mincho, monospace, Impact, and a rounded handwriting style
- **Adjustable size** — export at 128×128 (Slack's standard emoji size), 256×256, or 512×512
- **Padding & spacing controls** — fine-tune margins and character spacing
- **Scrolling animation** — animate the text left, right, up, or down and export it as a looping GIF
- **Live preview** — see the stamp at actual size before downloading

## Usage

1. Open the [live demo](https://ytmknd.github.io/TypeStamp) (or `index.html` locally).
2. Type your text and choose a layout mode.
3. Adjust colors, font, size, padding, and spacing to taste.
4. Optionally enable scrolling to animate the text.
5. Click **Download** to save a PNG (static) or GIF (scrolling) ready to upload as a Slack custom emoji.

## Running locally

No build step or dependencies are required — it's plain HTML/CSS/JS.

```bash
git clone https://github.com/ytmknd/TypeStamp.git
cd TypeStamp
```

Then open `index.html` in a browser, or serve the folder with any static file server, e.g.:

```bash
npx serve .
```

## Tech

- Vanilla HTML/CSS/JavaScript, no frameworks or build tools
- GIF encoding via the bundled [omggif](https://github.com/deanm/omggif) library (MIT licensed, © Dean McNamee)

## License

MIT
