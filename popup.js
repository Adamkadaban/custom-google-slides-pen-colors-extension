const inputs = [...document.querySelectorAll('input[type="color"]')];
const status = document.getElementById('status');
const reset = document.getElementById('reset');
let saveTimer;
let beforeReset;

const readInputs = () => Object.fromEntries(inputs.map(({ id, value }) => [id, value]));

function fillInputs(colors = {}) {
  for (const input of inputs) input.value = colors[input.id] ?? input.defaultValue;
}

function setUndo(colors) {
  beforeReset = colors;
  reset.textContent = colors ? 'Undo' : 'Use Slides colors';
}

async function store(write, message = 'Saved') {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    await write();
    status.textContent = message;
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not save';
  }
}

function save() {
  const penColors = readInputs();
  return store(() => chrome.storage.sync.set({ penColors }));
}

for (const input of inputs) {
  // Dragging in the picker fires many events, and storage.sync limits write rate.
  input.addEventListener('input', () => {
    status.textContent = '';
    setUndo(undefined);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 300);
  });
}

// The popup closes as soon as it loses focus, which can beat the timer.
addEventListener('pagehide', () => {
  if (saveTimer) save();
});

reset.addEventListener('click', () => {
  if (beforeReset) {
    fillInputs(beforeReset);
    setUndo(undefined);
    save();
  } else {
    setUndo(readInputs());
    fillInputs();
    store(() => chrome.storage.sync.remove('penColors'), 'Slides colors restored');
  }
});

async function load() {
  try {
    const { penColors } = await chrome.storage.sync.get('penColors');
    fillInputs(penColors);
  } catch (error) {
    // Stay disabled: saving now would overwrite the colors that failed to load.
    console.error(error);
    status.textContent = 'Could not load colors. Reopen to try again.';
    return;
  }
  document.getElementById('pens').disabled = false;
  reset.disabled = false;
}

load();
