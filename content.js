function applyColors(colors = {}) {
  for (const n of [1, 2, 3, 4]) {
    // An empty value removes the variable, so the CSS falls back to the default.
    document.documentElement.style.setProperty(`--custom-pen-color-${n}`, colors[`color${n}`] ?? '');
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.penColors) applyColors(changes.penColors.newValue);
});

chrome.storage.sync.get('penColors').then(({ penColors }) => applyColors(penColors));
