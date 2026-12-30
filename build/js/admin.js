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

// Missing preview images are created when the module is saved.
const FOLDER = 'rf-panorama-360';
const skipped = new Set();

function hash(value) {
  let h = 0x811c9dc5;
  for (const char of value) h = Math.imul(h ^ char.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/** Scenes that wait for a click and have no preview, or an outdated one made by this module. */
function missingPreviews() {
  const general = document.querySelector('select[name$="[params][start]"], select[name="params[start]"]')?.value;
  const jobs = [];
  document.querySelectorAll('select[name$="[kind]"]').forEach((kind) => {
    const row = kind.closest('.subform-repeatable-group');
    const field = row?.querySelector('input[name$="[preview]"]');
    const media = field && findMedia(kind);
    if (!media || (row.querySelector('select[name$="[start]"]')?.value || general) !== 'click') return;
    const view = row.querySelector('input[name$="[view]"]')?.value ?? '';
    const id = hash(`${media.url.slice(Joomla.getOptions('system.paths').rootFull.length)}|${view.replace(/\s/g, '')}`);
    const current = field.value.split('#')[0];
    if (skipped.has(id) || (current && (!current.includes(`/${FOLDER}/`) || current.endsWith(`-${id}.jpg`)))) return;
    const name = decodeURIComponent(media.url.split('/').pop()).replace(/\.[^.]*$/, '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 50);
    jobs.push({ id, field, media: { ...media, start: parse(view) }, name: `${name || 'panorama'}-${id}.jpg` });
  });
  return jobs;
}

/** Joomla's own media manager stores the file, including its permission checks. */
async function store(path, data) {
  const token = Joomla.getOptions('csrf.token');
  const response = await fetch(`${Joomla.getOptions('system.paths').baseFull}index.php?option=com_media&format=json&task=api.files&path=${encodeURIComponent(`local-images:${path}`)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify({ ...data, [token]: 1 }),
  });
  // 409: folder or file is already there
  if (!response.ok && response.status !== 409) throw new Error(`${response.status} ${(await response.json().catch(() => ({}))).message ?? ''}`);
}

async function createPreviews(jobs) {
  const dialog = document.createElement('dialog');
  dialog.className = 'rf-picker rf-picker--busy';
  dialog.setAttribute('role', 'status');
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  document.body.append(dialog);
  dialog.showModal();
  let failed = 0;
  try {
    const { snapshot } = await import(`./viewer.js${new URL(import.meta.url).search}`);
    await store('/', { name: FOLDER });
    for (const [i, { id, field, media, name }] of jobs.entries()) {
      dialog.textContent = text('PREVIEW_BUSY').replace('%1$s', i + 1).replace('%2$s', jobs.length);
      try {
        const image = await snapshot(media);
        await store(`/${FOLDER}`, { name, content: image.split(',')[1] });
        const value = `images/${FOLDER}/${name}#joomlaImage://local-images/${FOLDER}/${name}?width=1600&height=900`;
        Joomla.selectedMediaFile ??= {};
        const element = field.closest('joomla-field-media');
        if (element?.setValue) element.setValue(value);
        else field.value = value;
      } catch (error) {
        failed++;
        skipped.add(id);
        console.error('RF Panorama 360:', error);
      }
    }
  } catch (error) {
    failed = jobs.length;
    jobs.forEach(({ id }) => skipped.add(id));
    console.error('RF Panorama 360:', error);
  }
  dialog.close();
  dialog.remove();
  return failed;
}

function watchSaving() {
  const submit = Joomla.submitbutton;
  let busy = false;
  Joomla.submitbutton = async function (task, ...rest) {
    if (busy) return undefined;
    const jobs = /\.(apply|save\w*)$/.test(task) ? missingPreviews() : [];
    if (!jobs.length) return submit.call(this, task, ...rest);
    busy = true;
    const failed = await createPreviews(jobs);
    busy = false;
    if (!failed) return submit.call(this, task, ...rest);
    // Nothing is lost: the next click on "Save" goes through without these previews.
    Joomla.renderMessages({ warning: [text('PREVIEW_FAILED')] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return undefined;
  };
}

if (document.readyState === 'complete') watchSaving();
else window.addEventListener('load', watchSaving);
