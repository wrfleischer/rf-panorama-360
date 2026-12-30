// Small starter: finds the modules on the page and loads the viewer when it is needed.
function setup(root) {
  if (root.dataset.rfReady) return;
  root.dataset.rfReady = '1';
  const config = JSON.parse(root.querySelector('[data-rf-config]').textContent);
  const start = root.querySelector('.rf-pano__start');
  const buttons = [...root.querySelectorAll('[data-rf-scene]')];
  let panorama = null;

  const open = async (index) => {
    root.classList.add('is-loading');
    try {
      panorama ??= import(`./viewer.js${new URL(import.meta.url).search}`).then(({ Panorama }) => new Panorama(root.querySelector('.rf-pano__view'), config, (active) => {
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
      }));
      const ready = await panorama;
      start.hidden = true;
      await ready.show(index);
    } catch (error) {
      panorama = null;
      start.hidden = false;
      start.querySelector('.rf-pano__badge').textContent = config.lang.loadError;
      console.error('RF Panorama 360:', error);
    } finally {
      root.classList.remove('is-loading');
    }
  };

  start.hidden = false;
  start.addEventListener('click', () => open(0));
  buttons.forEach((button) => button.addEventListener('click', () => open(Number(button.dataset.rfScene))));

  if (config.start === 'visible') {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!panorama) open(0);
    }, { rootMargin: '200px' });
    observer.observe(root);
  }
}

const scan = () => document.querySelectorAll('[data-rf-pano]').forEach(setup);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
else scan();
