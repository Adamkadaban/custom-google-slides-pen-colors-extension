const palettes = document.getElementsByClassName('punch-viewer-pen-color-palette');
let customized = false;

function applyColors(colors) {
  customized = Boolean(colors);
  for (const n of [1, 2, 3, 4]) {
    // An empty value removes the variable, so the CSS falls back to the default.
    document.documentElement.style.setProperty(`--custom-pen-color-${n}`, colors?.[`color${n}`] ?? '');
  }
  labelSwatches();
}

// Slides names its swatches Red, Black, Blue and Green, which custom colors make wrong.
function labelSwatches() {
  for (const palette of palettes) {
    palette.querySelectorAll('.goog-palette-cell').forEach((cell, i) => {
      cell.dataset.slidesName ??= cell.ariaLabel;
      const name = customized ? `Color ${i + 1}` : cell.dataset.slidesName;
      if (cell.ariaLabel === name) return;
      cell.ariaLabel = name;
      cell.querySelector('.goog-palette-colorswatch').title = name;
    });
  }
}

// Slides builds the pen menu the first time it is opened.
new MutationObserver(labelSwatches).observe(document, { childList: true, subtree: true });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.penColors) applyColors(changes.penColors.newValue);
});

chrome.storage.sync.get('penColors').then(({ penColors }) => applyColors(penColors));
