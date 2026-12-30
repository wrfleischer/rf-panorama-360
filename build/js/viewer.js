// The viewer itself. Loaded on demand, because three.js is large.
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin';
import { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin';
import { VideoPlugin } from '@photo-sphere-viewer/video-plugin';
import { EquirectangularVideoAdapter } from '@photo-sphere-viewer/equirectangular-video-adapter';

const deg = (n) => `${n}deg`;
export const angles = (p) => ({ yaw: deg(p.yaw), pitch: deg(p.pitch) });

const escapeHtml = (text) => {
  const box = document.createElement('div');
  box.textContent = text;
  return box.innerHTML.replace(/\n/g, '<br>');
};

function pin(spot, id, label, activate) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = `rf-pin rf-pin--${spot.action}`;
  element.setAttribute('aria-label', label);
  // Mouse and touch are reported by the viewer ("select-marker"); keys have to be handled here.
  element.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      activate();
    }
  });
  return {
    id,
    element,
    position: angles(spot.at),
    size: { width: 36, height: 36 },
    anchor: 'center center',
    tooltip: label ? { content: escapeHtml(label), trigger: spot.action === 'text' ? 'click' : 'hover', className: 'rf-tip' } : undefined,
    data: { spot },
  };
}

/** Every browser answers this differently. If one gives no answer, sound is assumed. */
function hasSound(video) {
  if (!video) return false;
  if ('mozHasAudio' in video) return video.mozHasAudio;
  if (video.audioTracks) return video.audioTracks.length > 0;
  if ('webkitAudioDecodedByteCount' in video) return video.webkitAudioDecodedByteCount > 0;
  return true;
}

export class Panorama {
  constructor(container, config, onScene = () => {}) {
    this.container = container;
    this.config = config;
    this.onScene = onScene;
    this.index = -1;
    this.viewer = null;
  }

  async show(index) {
    const scene = this.config.scenes[index];
    if (!scene || index === this.index) return;
    const previous = this.config.scenes[this.index];
    this.index = index;
    this.onScene(index);

    // Captions are HTML for the viewer, therefore titles are escaped.
    // Photos can be swapped inside the running viewer. Videos need their own adapter.
    if (this.viewer && previous?.kind === 'image' && scene.kind === 'image') {
      this.markers.clearMarkers();
      const autorotate = this.viewer.getPlugin(AutorotatePlugin);
      const turning = autorotate?.isEnabled();
      const done = await this.viewer
        .setPanorama(scene.url, { caption: escapeHtml(scene.title) || null, position: angles(scene.view ?? { yaw: 0, pitch: 0 }) })
        .catch(() => false);
      if (done === false || this.index !== index) return;
      this.markers.setMarkers(this.pins(scene));
      // The viewer stops the rotation when it changes the photo and does not resume by itself.
      // The idle timer respects visitors who switched the rotation off.
      if (turning) autorotate.start();
      else this.viewer.resetIdleTimer();
      return;
    }

    this.viewer?.destroy();
    this.create(scene);
  }

  /** Stops everything, so that a video does not keep playing behind the preview. */
  close() {
    this.viewer?.destroy();
    this.viewer = null;
    this.index = -1;
  }

  pins(scene) {
    const { scenes } = this.config;
    return scene.spots.map((spot, i) => {
      const id = `spot-${i}`;
      const label = spot.text || (spot.action === 'scene' ? scenes[spot.scene].title : spot.link) || '';
      return pin(spot, id, label, () => this.activate(spot, id));
    });
  }

  activate(spot, id) {
    if (spot.action === 'scene') this.show(spot.scene);
    else if (spot.action === 'link') {
      if (spot.newtab) window.open(spot.link, '_blank', 'noopener');
      else window.location.assign(spot.link);
    } else this.markers.toggleMarkerTooltip?.(id) ?? this.markers.showMarkerTooltip(id);
  }

  create(scene) {
    const { config } = this;
    const video = scene.kind === 'video';
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const auto = video && scene.autoplay && !calm;
    const rotate = !video && config.rotate > 0;
    const plugins = [[MarkersPlugin, { markers: this.pins(scene) }], GyroscopePlugin];

    if (video) plugins.push([VideoPlugin, { progressbar: true, bigbutton: true }]);
    if (rotate) {
      plugins.push([AutorotatePlugin, { autorotateSpeed: `${config.rotate}rpm`, autostartDelay: calm ? null : 3000, autostartOnIdle: !calm }]);
    }

    const navbar = config.controls
      ? [...(video ? ['videoPlay', 'videoVolume', 'videoTime'] : rotate ? ['autorotate'] : []), 'zoom', 'caption', 'gyroscope', 'fullscreen']
      : false;

    this.viewer = new Viewer({
      container: this.container,
      adapter: video ? [EquirectangularVideoAdapter, { autoplay: auto, muted: auto }] : undefined,
      panorama: video ? { source: scene.url } : scene.url,
      caption: escapeHtml(scene.title) || undefined,
      defaultYaw: deg(scene.view?.yaw ?? 0),
      defaultPitch: deg(scene.view?.pitch ?? 0),
      mousewheelCtrlKey: config.scroll,
      touchmoveTwoFingers: config.scroll,
      navbar,
      plugins,
      lang: config.lang,
    });
    if (auto) this.offerSound(this.viewer);
    this.markers = this.viewer.getPlugin(MarkersPlugin);
    this.markers.addEventListener('select-marker', ({ marker }) => {
      const { spot } = marker.data;
      if (spot.action !== 'text') this.activate(spot, marker.id);
    });
  }

  /** Browsers only start videos muted. The visitor gets a button, unless the video has no sound at all. */
  offerSound(viewer) {
    const player = viewer.getPlugin(VideoPlugin);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'rf-sound psv--capture-event';
    button.textContent = this.config.lang.soundOn;
    button.addEventListener('keydown', (event) => event.stopPropagation());
    button.addEventListener('click', () => player.setMute(false));

    const onProgress = () => {
      if (!player.isPlaying() || !hasSound(player.video)) return;
      player.removeEventListener('progress', onProgress);
      if (player.getVolume() === 0) viewer.container.append(button);
    };
    player.addEventListener('progress', onProgress);
    player.addEventListener('volume-change', ({ volume }) => {
      if (volume === 0) return;
      player.removeEventListener('progress', onProgress);
      button.remove();
    });
  }
}

/** Regular photo of the opening view, used as preview image. The browser renders it, also from very large files. */
export async function snapshot({ url, video, start }, width = 1600, height = 900) {
  const container = document.createElement('div');
  container.style.cssText = `position:fixed;top:0;left:-${width + 100}px;width:${width}px;height:${height}px`;
  document.body.append(container);
  let viewer = null;
  try {
    viewer = new Viewer({
      container,
      adapter: video ? [EquirectangularVideoAdapter, { muted: true }] : undefined,
      panorama: video ? { source: url } : url,
      defaultYaw: deg(start?.yaw ?? 0),
      defaultPitch: deg(start?.pitch ?? 0),
      navbar: false,
      rendererParameters: { preserveDrawingBuffer: true },
      plugins: video ? [[VideoPlugin, { progressbar: false, bigbutton: false }]] : [],
    });
    await new Promise((resolve, reject) => {
      viewer.addEventListener('ready', resolve, { once: true });
      viewer.addEventListener('panorama-error', ({ error }) => reject(error), { once: true });
      setTimeout(() => reject(new Error('Timeout')), 120000);
    });
    if (video) await seek(viewer.getPlugin(VideoPlugin).video);
    // The texture reaches the canvas with the next frames.
    for (let i = 0; i < 5; i++) {
      viewer.needsUpdate();
      await new Promise(requestAnimationFrame);
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(container.querySelector('canvas'), 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    viewer?.destroy();
    container.remove();
  }
}

/** Many videos begin with a black frame, therefore a moment later is used. */
async function seek(video) {
  const frame = new Promise((resolve) => {
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(resolve);
    else video.addEventListener('seeked', () => setTimeout(resolve, 300), { once: true });
    setTimeout(resolve, 15000);
  });
  video.currentTime = Math.min(1, (video.duration || 0) / 2);
  await frame;
}

/** Viewer for the backend dialog: a click moves the pin. */
export function createPicker(container, { url, video, start, lang, onPick }) {
  const place = (at) => ({ id: 'pick', html: '<span class="rf-pin rf-pin--text"></span>', position: angles(at), size: { width: 36, height: 36 }, anchor: 'center center' });
  const viewer = new Viewer({
    container,
    adapter: video ? [EquirectangularVideoAdapter, { muted: true }] : undefined,
    panorama: video ? { source: url } : url,
    defaultYaw: deg(start?.yaw ?? 0),
    defaultPitch: deg(start?.pitch ?? 0),
    navbar: video ? ['videoPlay', 'videoTime', 'zoom'] : ['zoom'],
    plugins: [[MarkersPlugin, { markers: start ? [place(start)] : [] }], ...(video ? [[VideoPlugin, { bigbutton: false }]] : [])],
    lang,
  });
  const markers = viewer.getPlugin(MarkersPlugin);
  viewer.addEventListener('click', ({ data }) => {
    const toDeg = (rad) => Math.round((rad * 1800) / Math.PI) / 10;
    let yaw = toDeg(data.yaw);
    if (yaw > 180) yaw = Math.round((yaw - 360) * 10) / 10;
    const at = { yaw, pitch: toDeg(data.pitch) };
    markers.setMarkers([place(at)]);
    onPick(at);
  });
  return viewer;
}
