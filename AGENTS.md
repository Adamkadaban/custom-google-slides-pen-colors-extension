# Chrome Extension: Custom Pen Colors for Google Slides

## Overview
A Chrome extension (Manifest V3) that lets users customize the 4 pen annotation colors in Google Slides presentation mode.

## Requirements
1. Clicking the extension icon opens a popup with 4 color pickers.
2. The pen draws in color 1 as soon as it is turned on, before the pen menu is opened.
3. The toolbar pen icon shows color 1 at first, then the most recently selected color.
4. Colors apply whether they were saved before or during a presentation, and survive leaving and re-entering it.
5. Slide content and the laser pointer never change color.

## Design
Slides tags ink with one of 4 built-in colors. `pen-colors.css` maps each one to `--custom-pen-color-1` through `4`, and `content.js` sets those variables from storage. It also relabels the menu swatches "Color 1" through "Color 4" while custom colors are set. There is no page script and no patching of Slides internals. Prefer keeping it that way: matching on the built-in color means selection, defaults and the indicator all stay correct without tracking any state.

| Target | Selector | Built-in color appears in |
|--------|----------|---------------------------|
| Ink and pen cursor | `.punch-slide-markup-surface` | `stroke` / `fill` attributes, hex |
| Menu swatches | `.punch-viewer-pen-color-palette .goog-palette-colorswatch` | inline `background-color`, rgb |
| Toolbar indicator | `.goog-color-menu-button-indicator` | inline `border-bottom-color`, rgb |

Built-in colors: `#FE5252`, `#000000`, `#4285F4`, `#0E9C50`. If Google changes them, update `pen-colors.css`, the default values in `popup.html`, and the tests.

Presenting from the editor loads the viewer in an iframe, so `all_frames` is required.

## Storage
`chrome.storage.sync` key `penColors`: `{ color1, color2, color3, color4 }` as hex strings. A missing key means the Slides defaults.

## Testing
`SLIDES_URL=<link-viewable deck> npm test` drives the live Slides viewer. Run it after any change to the selectors.
