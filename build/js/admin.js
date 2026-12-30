// Backend: button "Pick in the image" next to every position field.
const text = (key) => Joomla.Text._(`MOD_RF_PANORAMA360_${key}`);
const parse = (value) => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*;\s*(-?\d+(?:\.\d+)?)\s*$/.exec(value);
  return m ? { yaw: Number(m[1]), pitch: Number(m[2]) } : null;
};

/** The file of the scene the field belongs to (hotspots sit one level deeper). */
function findMedia(field) {
  for (let row = field.closest('.subform-repeatable-group'); row; row = row.parentElement.closest('.subform-repeatable-group')) {
    const kind = row.querySelector('select[name$="[kind]"]');
    if (!kind) continue;
    const video = kind.value === 'video';
    const input = row.querySelector(`input[name$="[${video ? 'video' : 'image'}]"]`);
    const path = (input?.value ?? '').split('#')[0].trim();
    if (!path) return null;
    const base = Joomla.getOptions('system.paths').rootFull;
    return { video, url: new URL(path.split('/').map((p) => (p.includes(':') ? p : encodeURIComponent(decodeURIComponent(p)))).join('/'), base).href };
  }
  return null;
}

async function pick(button) {
  const input = button.closest('.rf-position').querySelector('input');
  const media = findMedia(button);
  if (!media) {
    Joomla.renderMessages({ warning: [text('PICK_NOFILE')] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'rf-picker';
  const make = (tag, className, content = '') => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = content;
    return element;
  };
  const title = make('h3', 'rf-picker__title', text('PICK_TITLE'));
  title.id = 'rf-picker-title';
  dialog.setAttribute('aria-labelledby', title.id);
  const view = make('div', 'rf-picker__view');
  const bar = make('div', 'rf-picker__bar');
  const value = make('output', 'rf-picker__value', input.value);
  const cancel = make('button', 'btn btn-secondary', text('PICK_CANCEL'));
  const apply = make('button', 'btn btn-success', text('PICK_APPLY'));
  cancel.type = 'button';
  apply.type = 'button';
  bar.append(value, cancel, apply);
  dialog.append(title, make('p', 'rf-picker__hint', text('PICK_HINT')), view, bar);
  document.body.append(dialog);

  let viewer = null;
  let picked = parse(input.value);
  apply.disabled = !picked;
  dialog.addEventListener('close', () => {
    viewer?.destroy();
    dialog.remove();
    button.focus();
  });
  cancel.addEventListener('click', () => dialog.close());
  apply.addEventListener('click', () => {
    input.value = `${picked.yaw}; ${picked.pitch}`;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    dialog.close();
  });
  dialog.showModal();

  const { createPicker } = await import(`./viewer.js${new URL(import.meta.url).search}`);
  if (!dialog.open) return;
  viewer = createPicker(view, {
    ...media,
    start: picked,
    lang: { loadError: text('JS_LOADERROR') },
    onPick: (at) => {
      picked = at;
      value.textContent = `${at.yaw}; ${at.pitch}`;
      apply.disabled = false;
    },
  });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest?.('[data-rf-pick]');
  if (button) pick(button);
});
