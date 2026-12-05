import { BROADCAST_CHANNEL_NAME, MSG } from '../shared/constants.js';
import { applyTranslations, normalizeLanguage, t } from '../shared/i18n.js';
import { formatBytes, formatDuration } from '../shared/storage.js';

const statusPill = document.getElementById('status-pill');
const wallpaperPowerToggle = document.getElementById('wallpaper-power-toggle');
const wallpaperToggleDesc = document.getElementById('wallpaper-toggle-desc');
const toggleWindowBtn = document.getElementById('toggle-window-btn');
const dropFocusBtn = document.getElementById('drop-focus-btn');
const fpsBadge = document.getElementById('fps-badge');
const activeVideoName = document.getElementById('active-video-name');
const activeVideoMeta = document.getElementById('active-video-meta');
const playPauseBtn = document.getElementById('play-pause-btn');
const muteBtn = document.getElementById('mute-btn');
const volumeSlider = document.getElementById('volume-slider');
const speedSelect = document.getElementById('speed-select');
const fitSelect = document.getElementById('fit-select');
const focusDropperToggle = document.getElementById('focus-dropper-toggle');
const focusModeSelect = document.getElementById('focus-mode-select');
const ecoPauseToggle = document.getElementById('eco-pause-toggle');
const autostartToggle = document.getElementById('autostart-toggle');
const languageSelect = document.getElementById('language-select');
const openManagerBtn = document.getElementById('open-manager-btn');

const bus = new BroadcastChannel(BROADCAST_CHANNEL_NAME);

let latestState = null;

function getLang() {
  return normalizeLanguage(latestState?.settings?.language);
}

function renderStats(stats, isOpen) {
  const lang = getLang();
  if (!isOpen || !stats) {
    fpsBadge.textContent = t(lang, 'fpsWaiting');
    return;
  }
  const dropped = stats.droppedFrames
    ? t(lang, 'fpsDropSuffix', { count: stats.droppedFrames })
    : '';
  fpsBadge.textContent = `${stats.fps.toFixed(1)} FPS${dropped}`;
}

function renderState(state) {
  latestState = state;
  const { settings, activeVideo, isWallpaperOpen, playbackStats } = state;
  const lang = normalizeLanguage(settings.language);

  applyTranslations(document, lang);

  statusPill.dataset.active = String(isWallpaperOpen);
  statusPill.textContent = t(lang, isWallpaperOpen ? 'statusActive' : 'statusInactive');
  wallpaperPowerToggle.checked = isWallpaperOpen;
  wallpaperToggleDesc.textContent = t(
    lang,
    isWallpaperOpen ? 'masterToggleOnDesc' : 'masterToggleOffDesc'
  );
  toggleWindowBtn.textContent = t(
    lang,
    isWallpaperOpen ? 'btnDisableWallpaper' : 'btnEnableWallpaper'
  );
  dropFocusBtn.disabled = !isWallpaperOpen;

  if (activeVideo) {
    activeVideoName.textContent = activeVideo.name;
    const dims =
      activeVideo.width && activeVideo.height
        ? `${activeVideo.width}×${activeVideo.height}`
        : t(lang, 'resAuto');
    activeVideoMeta.textContent = `${dims} • ${formatDuration(activeVideo.duration)} • ${formatBytes(activeVideo.size)}`;
  } else {
    activeVideoName.textContent = t(lang, 'noVideoTitle');
    activeVideoMeta.textContent = t(lang, 'noVideoMeta');
  }

  renderStats(playbackStats, isWallpaperOpen);

  playPauseBtn.textContent = t(lang, settings.isPlaying ? 'btnPause' : 'btnPlay');
  muteBtn.textContent = t(lang, settings.muted ? 'btnUnmute' : 'btnMute');
  volumeSlider.value = String(settings.volume ?? 0.25);
  speedSelect.value = String(settings.playbackRate ?? 1);
  fitSelect.value = settings.objectFit || 'cover';
  focusDropperToggle.checked = Boolean(settings.focusDropperEnabled);
  focusModeSelect.value = settings.focusDropperMode || 'refocus-last';
  focusModeSelect.disabled = !settings.focusDropperEnabled;
  ecoPauseToggle.checked = Boolean(settings.pauseWhenHidden);
  autostartToggle.checked = Boolean(settings.autoStart);
  languageSelect.value = lang;
}

async function refreshState() {
  const state = await chrome.runtime.sendMessage({ type: MSG.GET_STATE });
  if (state) {
    renderState(state);
  }
}

async function patchSettings(patch) {
  const res = await chrome.runtime.sendMessage({ type: MSG.UPDATE_SETTINGS, patch });
  if (res?.settings && latestState) {
    latestState.settings = res.settings;
    renderState(latestState);
  }
}

async function setWallpaperActive(enable) {
  wallpaperPowerToggle.disabled = true;
  toggleWindowBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({
      type: enable ? MSG.OPEN_WALLPAPER : MSG.CLOSE_WALLPAPER
    });
    if (res && res.ok === false) {
      const msg = res.error || res.reason;
      wallpaperToggleDesc.textContent = t(getLang(), 'failPrefix', { msg });
      activeVideoMeta.textContent = t(getLang(), 'errPrefix', { msg });
    }
    await refreshState();
  } finally {
    wallpaperPowerToggle.disabled = false;
    toggleWindowBtn.disabled = false;
  }
}

wallpaperPowerToggle.addEventListener('change', async (e) => {
  await setWallpaperActive(e.target.checked);
});

toggleWindowBtn.addEventListener('click', async () => {
  const shouldEnable = !Boolean(latestState?.isWallpaperOpen);
  await setWallpaperActive(shouldEnable);
});

dropFocusBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: MSG.DROP_FOCUS, force: true });
});

playPauseBtn.addEventListener('click', async () => {
  if (!latestState) return;
  await patchSettings({ isPlaying: !latestState.settings.isPlaying });
});

muteBtn.addEventListener('click', async () => {
  if (!latestState) return;
  await patchSettings({ muted: !latestState.settings.muted });
});

volumeSlider.addEventListener('input', async (e) => {
  const volume = Number(e.target.value);
  await patchSettings({ volume, muted: volume === 0 });
});

speedSelect.addEventListener('change', async (e) => {
  await patchSettings({ playbackRate: Number(e.target.value) });
});

fitSelect.addEventListener('change', async (e) => {
  await patchSettings({ objectFit: e.target.value });
});

focusDropperToggle.addEventListener('change', async (e) => {
  await patchSettings({ focusDropperEnabled: e.target.checked });
});

focusModeSelect.addEventListener('change', async (e) => {
  await patchSettings({ focusDropperMode: e.target.value });
});

ecoPauseToggle.addEventListener('change', async (e) => {
  await patchSettings({ pauseWhenHidden: e.target.checked });
});

autostartToggle.addEventListener('change', async (e) => {
  await patchSettings({ autoStart: e.target.checked });
});

languageSelect.addEventListener('change', async (e) => {
  await patchSettings({ language: normalizeLanguage(e.target.value) });
});

openManagerBtn.addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: MSG.OPEN_MANAGER });
  window.close();
});

bus.addEventListener('message', (event) => {
  if (event.data?.type === MSG.PLAYBACK_STATS && latestState) {
    latestState.playbackStats = event.data.stats;
    renderStats(event.data.stats, latestState.isWallpaperOpen);
  }
});

chrome.storage.onChanged.addListener(() => {
  refreshState().catch(() => {});
});

window.addEventListener('pagehide', () => {
  bus.close();
});

document.addEventListener('DOMContentLoaded', () => {
  refreshState().catch(() => {});
});
