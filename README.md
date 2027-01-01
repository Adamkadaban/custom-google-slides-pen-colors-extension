<div align="center">

<img src="icons/icon.svg" width="96" alt="">

# Custom Pen Colors for Google Slides

Chrome extension for customizing the 4 pen colors in Google Slides presentation mode.

<img src="docs/screenshot.png" width="720" alt="Google Slides presentation with custom pen colors and the extension popup">

</div>

## Install

1. [Download the ZIP](https://github.com/Adamkadaban/custom-google-slides-pen-colors-extension/archive/refs/heads/main.zip) and extract it, or clone this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the project folder.

If a presentation is already open, exit and re-enter presentation mode.

## Usage

Click the extension icon to pick your 4 colors. Changes save automatically and sync across Chrome (`storage` is the only permission).

In presentation mode, turn on the pen with <kbd>Shift</kbd>+<kbd>L</kbd> or from the three-dot menu. The pen starts on color 1. Slide content and the laser pointer are not affected.

To change colors mid-presentation without losing your drawings, press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> to exit full screen while keeping the slideshow open. Existing drawings on the slide update immediately. Click **Use Slides colors** to reset to the defaults.

## Development

The Playwright tests run against a live Google Slides presentation. Use a link-viewable deck with at least 2 slides:

```sh
npm install && npx playwright install chromium
SLIDES_URL="https://docs.google.com/presentation/d/<ID>/edit" npm test
```

`npm run package` builds `extension.zip` for the Chrome Web Store. See [AGENTS.md](AGENTS.md) for implementation details.

## Privacy

No data is collected. See the [privacy policy](PRIVACY.md).

## License

[MIT](LICENSE). Google Slides is a trademark of Google LLC. Use of this trademark is subject to Google Permissions.
