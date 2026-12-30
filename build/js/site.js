// Small starter: finds the modules on the page and loads the viewer when it is needed.
function setup(root) {
  if (root.dataset.rfReady) return;
  root.dataset.rfReady = '1';
  const config = JSON.parse(root.querySelector('[data-rf-config]').textContent);
  const start = root.querySelector('.rf-pano__start');
  const title = start.querySelector('.rf-pano__title');
  const badge = start.querySelector('.rf-pano__badge');
  const buttons = [...root.querySelectorAll('[data-rf-scene]')];
  let panorama = null;
  let current = 0;
  let request = 0; // Only the latest choice of the visitor counts.

  const select = (index) => {
    current = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  };

  // Shows what would open, without loading the panorama itself.
  const cover = (index) => {
    const scene = config.scenes[index];
    select(index);
    start.style.backgroundImage = scene.preview ? `url(${JSON.stringify(scene.preview)})` : '';
    if (title) {
      title.textContent = scene.title;
      title.hidden = !scene.title;
    }
    badge.textContent = scene.kind === 'video' ? config.lang.openVideo : config.lang.openImage;
    start.hidden = false;
  };

  const open = async (index) => {
    const mine = ++request;
    root.classList.add('is-loading');
    try {
      panorama ??= import(`./viewer.js${new URL(import.meta.url).search}`)
        .then(({ Panorama }) => new Panorama(root.querySelector('.rf-pano__view'), config, select));
      const ready = await panorama;
      if (mine !== request) return;
      start.hidden = true;
      await ready.show(index);
    } catch (error) {
      panorama = null;
      console.error('RF Panorama 360:', error);
      if (mine !== request) return;
      start.hidden = false;
      badge.textContent = config.lang.loadError;
    } finally {
      if (mine === request) root.classList.remove('is-loading');
    }
  };

  const choose = (index) => {
    if (index === current && start.hidden) return;
    if (!config.scenes[index].wait) {
      if (!start.hidden) cover(index);
      open(index);
      return;
    }
    request++;
    root.classList.remove('is-loading');
    cover(index);
    panorama?.then((viewer) => viewer.close()).catch(() => {});
  };

  cover(0);
  start.addEventListener('click', () => open(current));
  buttons.forEach((button) => button.addEventListener('click', () => choose(Number(button.dataset.rfScene))));

  if (!config.scenes[0].wait) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!request) open(0);
    }, { rootMargin: '200px' });
    observer.observe(root);
  }
}

const scan = () => document.querySelectorAll('[data-rf-pano]').forEach(setup);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
else scan();
