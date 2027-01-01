# Custom Pen Colors for Google Slides

Chrome extension (Manifest V3) to customize the 4 pen annotation colors in Google Slides presentation mode.

## Why?

Google Slides only offers 4 fixed pen colors (red, black, blue, green) when annotating in presentation mode. This extension lets you pick your own colors.

## Install

1. Clone or download this repo
2. Open `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** → select this folder
5. Open a Google Slides presentation and enter present mode (if you were already presenting, exit and start again)

## Usage

1. Click the extension icon in Chrome toolbar
2. Pick your 4 custom colors. They save as you pick them.
3. Turn on the pen in presentation mode (three-dot menu, or Shift+L)

The pen starts on color 1. Changes also apply while you are presenting, including to
ink already on the slide. **Use Slides colors** brings back the originals.

## How It Works

Google Slides marks ink, the pen cursor, the menu swatches and the toolbar
indicator with one of 4 built-in colors. The extension leaves that internal state
alone and changes how each built-in color is displayed:

- `pen-colors.css` maps each built-in color to a CSS variable. The ink rules only
  match the drawing layer, so slide content using the same colors is not affected.
- `content.js` sets those variables from `chrome.storage.sync`, so colors persist
  and sync across your devices. It also renames the swatches in tooltips and for
  screen readers, from Red, Black, Blue and Green to Color 1 through Color 4.

The only permission is `storage`. No data is collected or sent to the developer.

## Development

The tests load the extension in Chromium and draw on a real presentation. Use a
deck that anyone with the link can view and that has at least 2 slides:
```bash
npm install
npx playwright install chromium
SLIDES_URL="https://docs.google.com/presentation/d/<ID>/edit" npm test
```
Add `HEADED=1` to watch it run. `npm run package` builds `extension.zip` for the
Chrome Web Store.

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3) |
| `popup.html/css/js` | Color picker popup UI |
| `pen-colors.css` | Maps the built-in pen colors to custom ones |
| `content.js` | Passes saved colors to the stylesheet and renames the swatches |
| `test/e2e.test.js` | Playwright tests against live Google Slides |
| `store/` | Chrome Web Store images |

## License

[MIT](LICENSE)

Google Slides is a trademark of Google LLC. Use of this trademark is subject to
Google Permissions.
