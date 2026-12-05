import { BROADCAST_CHANNEL_NAME, MSG } from '../shared/constants.js';
import { applyTranslations, normalizeLanguage, t } from '../shared/i18n.js';
import { getVideoFileFromOpfs } from '../shared/opfs.js';
import { getActiveVideo, getSettings } from '../shared/storage.js';

const videoEl = document.getElementById('wallpaper-video');
const emptyStateEl = document.getElementById('empty-state');
const errorBannerEl = document.getElementById('error-banner');
const errorMessageEl = document.getElementById('error-message');
const openManagerBtn = document.getElementById('open-manager-btn');
const errorManagerBtn = document.getElementById('error-manager-btn');
const contextMenuEl = document.getElementById('wallpaper-context-menu');
const ctxOpenManagerBtn = document.getElementById('ctx-open-manager');

const bus = new BroadcastChannel(BROADCAST_CHANNEL_NAME);

let currentBlobUrl = null;
let currentVideoId = null;
let currentSettings = null;
let hasLoadedVideo = false;
let isContextMenuOpen = false;
let contextMenuOpenedAt = 0;
let focusDropTimer = null;
let fpsFrameCount = 0;
let fpsWindowStart = 0;
let lastStatsSentAt = 0;
let rvfcHandle = null;

function getLang() {
  return normalizeLanguage(currentSettings?.language);
}

function syncLanguageUI() {
  const lang = getLang();
  applyTranslations(document, lang);
  document.title = t(lang, 'wallpaperDocTitle');
}

function cancelScheduledFocusDrop() {
  if (focusDropTimer !== null) {
    clearTimeout(focusDropTimer);
    focusDropTimer = null;
  }
}

function scheduleFocusDrop(delayMs = 160) {
  if (isContextMenuOpen || !hasLoadedVideo || !currentSettings?.focusDropperEnabled) return;
  cancelScheduledFocusDrop();
  focusDropTimer = setTimeout(() => {
    focusDropTimer = null;
    if (!isContextMenuOpen) {
      triggerFocusDrop();
    }
  }, delayMs);
}

function revokeCurrentBlobUrl() {
  if (currentBlobUrl) {
    URL.revokeObjectURL(currentBlobUrl);
    currentBlobUrl = null;
  }
}

function showError(msg) {
  errorMessageEl.textContent = msg;
  errorBannerEl.hidden = false;
}

function hideError() {
  errorBannerEl.hidden = true;
  errorMessageEl.textContent = '';
}

function openContextMenu(clientX, clientY) {
  cancelScheduledFocusDrop();
  isContextMenuOpen = true;
  contextMenuOpenedAt = Date.now();
  chrome.runtime.sendMessage({ type: MSG.SET_CONTEXT_MENU_OPEN, open: true }).catch(() => {});

  syncLanguageUI();
  contextMenuEl.hidden = false;

  const menuWidth = contextMenuEl.offsetWidth || 220;
  const menuHeight = contextMenuEl.offsetHeight || 52;
  const maxX = Math.max(8, window.innerWidth - menuWidth - 8);
  const maxY = Math.max(8, window.innerHeight - menuHeight - 8);
  const posX = Math.min(Math.max(8, clientX), maxX);
  const posY = Math.min(Math.max(8, clientY), maxY);

  contextMenuEl.style.left = `${posX}px`;
  contextMenuEl.style.top = `${posY}px`;
}

function closeContextMenu(dropFocusAfter = false) {
  if (!isContextMenuOpen && contextMenuEl.hidden) return;
  isContextMenuOpen = false;
  contextMenuEl.hidden = true;
  chrome.runtime
    .sendMessage({ type: MSG.SET_CONTEXT_MENU_OPEN, open: false, dropFocus: dropFocusAfter })
    .catch(() => {});
}

function applySettingsToVideo(settings) {
  currentSettings = settings;
  syncLanguageUI();

  videoEl.muted = Boolean(settings.muted);
  videoEl.volume = Number.isFinite(settings.volume) ? settings.volume : 0.25;
  videoEl.playbackRate = Number.isFinite(settings.playbackRate) ? settings.playbackRate : 1.0;
  videoEl.dataset.fit = settings.objectFit || 'cover';

  if (!hasLoadedVideo) return;

  const shouldPlay =
    Boolean(settings.isPlaying) && !(settings.pauseWhenHidden && document.hidden);

  if (shouldPlay && videoEl.paused) {
    videoEl.play().catch(() => {
      if (!videoEl.muted) {
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      }
    });
  } else if (!shouldPlay && !videoEl.paused) {
    videoEl.pause();
  }
}

async function loadActiveWallpaper(forceReload = false) {
  const [settings, activeVideo] = await Promise.all([getSettings(), getActiveVideo()]);
  currentSettings = settings;
  syncLanguageUI();

  if (!activeVideo) {
    hasLoadedVideo = false;
    currentVideoId = null;
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    revokeCurrentBlobUrl();
    hideError();
    emptyStateEl.hidden = false;
    return;
  }

  emptyStateEl.hidden = true;

  if (!forceReload && currentVideoId === activeVideo.id && currentBlobUrl) {
    applySettingsToVideo(settings);
    return;
  }

  const file = await getVideoFileFromOpfs(activeVideo.fileName);
  if (!file) {
    hasLoadedVideo = false;
    currentVideoId = null;
    revokeCurrentBlobUrl();
    showError(t(getLang(), 'opfsFileMissing', { name: activeVideo.name }));
    emptyStateEl.hidden = false;
    return;
  }

  hideError();
  revokeCurrentBlobUrl();

  currentBlobUrl = URL.createObjectURL(file);
  currentVideoId = activeVideo.id;
  hasLoadedVideo = true;

  videoEl.src = currentBlobUrl;
  applySettingsToVideo(settings);
}

async function triggerFocusDrop() {
  if (isContextMenuOpen || !hasLoadedVideo || !currentSettings?.focusDropperEnabled) return;
  try {
    await chrome.runtime.sendMessage({ type: MSG.DROP_FOCUS });
  } catch {
    // Ignore transient message errors while SW wakes up.
  }
}

function publishStats(fps) {
  const quality =
    typeof videoEl.getVideoPlaybackQuality === 'function'
      ? videoEl.getVideoPlaybackQuality()
      : null;

  const stats = {
    fps,
    droppedFrames: quality?.droppedVideoFrames ?? 0,
    totalFrames: quality?.totalVideoFrames ?? 0,
    width: videoEl.videoWidth || 0,
    height: videoEl.videoHeight || 0,
    paused: videoEl.paused,
    updatedAt: Date.now()
  };

  chrome.runtime.sendMessage({ type: MSG.PLAYBACK_STATS, stats }).catch(() => {});
  bus.postMessage({ type: MSG.PLAYBACK_STATS, stats });
}

function startFpsTelemetry() {
  if (typeof videoEl.requestVideoFrameCallback !== 'function') return;

  const onFrame = (now) => {
    if (!fpsWindowStart) {
      fpsWindowStart = now;
    }
    fpsFrameCount += 1;

    const elapsed = now - fpsWindowStart;
    if (elapsed >= 1000) {
      const fps = Number(((fpsFrameCount * 1000) / elapsed).toFixed(1));
      fpsFrameCount = 0;
      fpsWindowStart = now;

      if (now - lastStatsSentAt >= 1200) {
        lastStatsSentAt = now;
        publishStats(fps);
      }
    }

    rvfcHandle = videoEl.requestVideoFrameCallback(onFrame);
  };

  rvfcHandle = videoEl.requestVideoFrameCallback(onFrame);
}

// --- Event Listeners ---

window.addEventListener('focus', () => {
  // Delay slightly so right-click / two-finger tap can open the context menu without racing Focus-Dropper.
  scheduleFocusDrop(180);
});

window.addEventListener('blur', () => {
  // Ignore transient blur events emitted while the popup window activates on right-click.
  if (isContextMenuOpen && Date.now() - contextMenuOpenedAt > 450) {
    closeContextMenu(false);
  }
});

document.addEventListener('pointerdown', (event) => {
  if (event.button === 2 || (event.ctrlKey && event.button === 0)) {
    cancelScheduledFocusDrop();
    isContextMenuOpen = true;
    contextMenuOpenedAt = Date.now();
    chrome.runtime.sendMessage({ type: MSG.SET_CONTEXT_MENU_OPEN, open: true }).catch(() => {});
    return;
  }

  if (event.target instanceof Element && event.target.closest('#wallpaper-context-menu')) {
    return;
  }

  if (isContextMenuOpen) {
    closeContextMenu(true);
    return;
  }

  if (event.target instanceof Element && event.target.closest('[data-interactive]')) {
    return;
  }

  scheduleFocusDrop(140);
});

document.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  openContextMenu(event.clientX, event.clientY);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isContextMenuOpen) {
    closeContextMenu(true);
  }
});

document.addEventListener('visibilitychange', () => {
  if (currentSettings) {
    applySettingsToVideo(currentSettings);
  }
});

videoEl.addEventListener('loadeddata', () => {
  publishStats(0);
});

videoEl.addEventListener('error', () => {
  showError(t(getLang(), 'unsupportedCodec'));
});

for (const btn of [openManagerBtn, errorManagerBtn]) {
  btn.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: MSG.OPEN_MANAGER });
  });
}

ctxOpenManagerBtn.addEventListener('click', async () => {
  closeContextMenu(false);
  await chrome.runtime.sendMessage({ type: MSG.OPEN_MANAGER });
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.videos || changes.activeVideoId) {
    await loadActiveWallpaper(true);
  } else if (changes.settings?.newValue) {
    applySettingsToVideo(changes.settings.newValue);
  }
});

bus.addEventListener('message', async (event) => {
  if (event.data?.type === MSG.VIDEO_LIBRARY_UPDATED) {
    await loadActiveWallpaper(true);
  }
});

window.addEventListener('pagehide', () => {
  cancelScheduledFocusDrop();
  if (rvfcHandle !== null && typeof videoEl.cancelVideoFrameCallback === 'function') {
    videoEl.cancelVideoFrameCallback(rvfcHandle);
  }
  revokeCurrentBlobUrl();
  bus.close();
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    await chrome.runtime.sendMessage({ type: 'REGISTER_WALLPAPER_WINDOW' });
  } catch {
    // Ignore if SW is initializing.
  }
  await loadActiveWallpaper(true);
  startFpsTelemetry();
});
