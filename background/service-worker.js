import {
  DEFAULT_SETTINGS,
  MANAGER_PAGE_PATH,
  MSG,
  WALLPAPER_PAGE_PATH
} from '../shared/constants.js';
import {
  getActiveVideo,
  getSessionState,
  getSettings,
  getVideos,
  setActiveVideoId,
  updateSessionState,
  updateSettings
} from '../shared/storage.js';

/**
 * Safely retrieves a Chrome window by ID; returns null if it no longer exists.
 */
async function safeGetWindow(windowId) {
  if (typeof windowId !== 'number' || windowId < 0) return null;
  try {
    return await chrome.windows.get(windowId);
  } catch {
    return null;
  }
}

/**
 * Records the currently focused normal browser window so Focus-Dropper
 * can restore focus to it when the wallpaper window is accidentally clicked.
 */
async function captureLastNormalWindow() {
  try {
    const focused = await chrome.windows.getLastFocused();
    const { wallpaperWindowId } = await getSessionState();
    if (
      focused &&
      focused.id !== wallpaperWindowId &&
      focused.type === 'normal' &&
      focused.state !== 'minimized'
    ) {
      await updateSessionState({ lastActiveNormalWindowId: focused.id });
      return focused.id;
    }
  } catch {
    // Ignore when no normal window is open.
  }
  return null;
}

/**
 * Ensures the Borderless Wallpaper Window is open in `type: 'popup'` + `state: 'maximized'`
 * so the ChromeOS Shelf at the bottom remains visible and interactive.
 */
async function openWallpaperWindow() {
  const { isOpeningWallpaper } = await chrome.storage.session.get('isOpeningWallpaper');
  if (isOpeningWallpaper) {
    return { ok: false, reason: 'already-opening' };
  }

  await chrome.storage.session.set({ isOpeningWallpaper: true });
  try {
    const [session, settings] = await Promise.all([getSessionState(), getSettings()]);
    const existing = await safeGetWindow(session.wallpaperWindowId);

    if (existing) {
      if (existing.state === 'normal' || existing.state === 'minimized') {
        await chrome.windows.update(existing.id, { state: 'maximized' });
      }
      if (settings.focusDropperEnabled && existing.focused) {
        await dropFocusFromWallpaper(true);
      }
      return { ok: true, windowId: existing.id, alreadyOpen: true };
    }

    await captureLastNormalWindow();

    // Note: Chromium rejects `focused: false` when combined with `state: 'maximized'`
    // in `chrome.windows.create()`. Create maximized first, then immediately drop focus.
    let created;
    try {
      created = await chrome.windows.create({
        url: chrome.runtime.getURL(WALLPAPER_PAGE_PATH),
        type: 'popup',
        state: 'maximized'
      });
    } catch {
      created = await chrome.windows.create({
        url: chrome.runtime.getURL(WALLPAPER_PAGE_PATH),
        type: 'popup'
      });
    }

    if (created?.id != null) {
      await updateSessionState({ wallpaperWindowId: created.id, contextMenuOpen: false });

      const freshWin = await safeGetWindow(created.id);
      if (freshWin && freshWin.state === 'normal') {
        await chrome.windows.update(created.id, { state: 'maximized' });
      }

      if (settings.focusDropperEnabled) {
        await dropFocusFromWallpaper(true);
      }
    }

    return { ok: true, windowId: created?.id ?? null, alreadyOpen: false };
  } finally {
    await chrome.storage.session.set({ isOpeningWallpaper: false });
  }
}

async function closeWallpaperWindow() {
  const { wallpaperWindowId } = await getSessionState();
  const win = await safeGetWindow(wallpaperWindowId);
  if (win) {
    await chrome.windows.remove(win.id);
  }
  await updateSessionState({ wallpaperWindowId: null, playbackStats: null });
  return { ok: true };
}

async function toggleWallpaperWindow() {
  const { wallpaperWindowId } = await getSessionState();
  const win = await safeGetWindow(wallpaperWindowId);
  if (win) {
    return closeWallpaperWindow();
  }
  return openWallpaperWindow();
}

/**
 * Focus-Dropper: immediately drops focus from the wallpaper window so it never
 * traps keyboard/mouse focus or stays raised above user application windows.
 */
async function dropFocusFromWallpaper(force = false) {
  const [session, settings] = await Promise.all([getSessionState(), getSettings()]);
  const wallpaperWin = await safeGetWindow(session.wallpaperWindowId);

  if (!wallpaperWin) {
    if (session.wallpaperWindowId !== null) {
      await updateSessionState({ wallpaperWindowId: null });
    }
    return { dropped: false, reason: 'no-wallpaper-window' };
  }

  if (!force && !settings.focusDropperEnabled) {
    return { dropped: false, reason: 'disabled' };
  }

  if (!force && session.contextMenuOpen) {
    return { dropped: false, reason: 'context-menu-open' };
  }

  const now = Date.now();
  if (!force && now - (session.lastFocusDropAt || 0) < 120) {
    return { dropped: false, reason: 'debounced' };
  }
  await updateSessionState({ lastFocusDropAt: now });

  if (settings.focusDropperMode === 'refocus-last') {
    let targetWin = null;

    if (
      session.lastActiveNormalWindowId &&
      session.lastActiveNormalWindowId !== wallpaperWin.id
    ) {
      const candidate = await safeGetWindow(session.lastActiveNormalWindowId);
      if (candidate && candidate.state !== 'minimized') {
        targetWin = candidate;
      }
    }

    if (!targetWin) {
      const normalWindows = await chrome.windows.getAll({ windowTypes: ['normal'] });
      targetWin = normalWindows.find(
        (w) => w.id !== wallpaperWin.id && w.state !== 'minimized'
      );
    }

    if (targetWin) {
      try {
        await chrome.windows.update(targetWin.id, { focused: true });
        return {
          dropped: true,
          strategy: 'refocus-last',
          targetWindowId: targetWin.id
        };
      } catch {
        // Fall through to unfocus-only if target window closed mid-flight.
      }
    }
  }

  try {
    await chrome.windows.update(wallpaperWin.id, { focused: false });
    return { dropped: true, strategy: 'unfocus-only' };
  } catch {
    return { dropped: false, reason: 'update-failed' };
  }
}

async function openManagerTab() {
  const managerUrl = chrome.runtime.getURL(MANAGER_PAGE_PATH);
  const existingTabs = await chrome.tabs.query({ url: managerUrl });

  if (existingTabs.length > 0) {
    const tab = existingTabs[0];
    await chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId != null) {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return { ok: true, tabId: tab.id, reused: true };
  }

  const normalWindows = await chrome.windows.getAll({ windowTypes: ['normal'] });
  const { wallpaperWindowId } = await getSessionState();
  const targetWindow = normalWindows.find((w) => w.id !== wallpaperWindowId);

  if (targetWindow) {
    const tab = await chrome.tabs.create({
      windowId: targetWindow.id,
      url: managerUrl,
      active: true
    });
    await chrome.windows.update(targetWindow.id, { focused: true });
    return { ok: true, tabId: tab.id, reused: false };
  }

  const win = await chrome.windows.create({
    url: managerUrl,
    type: 'normal',
    focused: true
  });
  return { ok: true, windowId: win?.id ?? null, reused: false };
}

async function getFullState() {
  const [settings, videos, activeVideo, session] = await Promise.all([
    getSettings(),
    getVideos(),
    getActiveVideo(),
    getSessionState()
  ]);

  const wallpaperWin = await safeGetWindow(session.wallpaperWindowId);
  const isWallpaperOpen = Boolean(wallpaperWin);

  if (!isWallpaperOpen && session.wallpaperWindowId !== null) {
    await updateSessionState({ wallpaperWindowId: null, playbackStats: null });
  }

  return {
    settings,
    videos,
    activeVideo,
    isWallpaperOpen,
    wallpaperWindow: wallpaperWin
      ? {
          id: wallpaperWin.id,
          state: wallpaperWin.state,
          focused: wallpaperWin.focused,
          width: wallpaperWin.width,
          height: wallpaperWin.height
        }
      : null,
    playbackStats: isWallpaperOpen ? session.playbackStats : null
  };
}

// --- Top-level synchronous listener registrations (required for MV3) ---

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS, videos: [] });
  }
});

chrome.runtime.onStartup.addListener(async () => {
  const [settings, videos] = await Promise.all([getSettings(), getVideos()]);
  if (settings.autoStart && videos.length > 0) {
    await openWallpaperWindow();
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;

  const session = await getSessionState();
  if (windowId === session.wallpaperWindowId) {
    // Wait 200ms so right-click / two-finger tap can open the context menu before Focus-Dropper fires.
    await new Promise((resolve) => setTimeout(resolve, 200));
    await dropFocusFromWallpaper(false);
    return;
  }

  const win = await safeGetWindow(windowId);
  if (win && win.type === 'normal' && win.state !== 'minimized') {
    await updateSessionState({ lastActiveNormalWindowId: win.id });
  }
});

chrome.windows.onBoundsChanged.addListener(async (win) => {
  const session = await getSessionState();
  if (win.id === session.wallpaperWindowId && win.state === 'normal') {
    try {
      await chrome.windows.update(win.id, { state: 'maximized' });
    } catch {
      // Ignore if window is closing.
    }
  }
});

chrome.windows.onRemoved.addListener(async (windowId) => {
  const session = await getSessionState();
  if (windowId === session.wallpaperWindowId) {
    await updateSessionState({
      wallpaperWindowId: null,
      playbackStats: null,
      contextMenuOpen: false
    });
  } else if (windowId === session.lastActiveNormalWindowId) {
    await updateSessionState({ lastActiveNormalWindowId: null });
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-wallpaper') {
    await toggleWallpaperWindow();
  } else if (command === 'toggle-playback') {
    const settings = await getSettings();
    await updateSettings({ isPlaying: !settings.isPlaying });
  } else if (command === 'drop-focus') {
    await dropFocusFromWallpaper(true);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      switch (message?.type) {
        case 'REGISTER_WALLPAPER_WINDOW': {
          const winId = sender?.tab?.windowId ?? message.windowId ?? null;
          if (typeof winId === 'number') {
            await updateSessionState({ wallpaperWindowId: winId });
            const settings = await getSettings();
            const win = await safeGetWindow(winId);
            if (win && win.state === 'normal') {
              await chrome.windows.update(winId, { state: 'maximized' });
            }
            if (settings.focusDropperEnabled) {
              await dropFocusFromWallpaper(false);
            }
          }
          sendResponse({ ok: true, windowId: winId });
          break;
        }

        case MSG.OPEN_WALLPAPER:
          sendResponse(await openWallpaperWindow());
          break;

        case MSG.CLOSE_WALLPAPER:
          sendResponse(await closeWallpaperWindow());
          break;

        case MSG.TOGGLE_WALLPAPER:
          sendResponse(await toggleWallpaperWindow());
          break;

        case MSG.OPEN_MANAGER:
          sendResponse(await openManagerTab());
          break;

        case MSG.DROP_FOCUS:
          sendResponse(await dropFocusFromWallpaper(Boolean(message.force)));
          break;

        case MSG.SET_CONTEXT_MENU_OPEN: {
          const isOpen = Boolean(message.open);
          await updateSessionState({ contextMenuOpen: isOpen });
          if (!isOpen && message.dropFocus) {
            const settings = await getSettings();
            if (settings.focusDropperEnabled) {
              await dropFocusFromWallpaper(true);
            }
          }
          sendResponse({ ok: true, contextMenuOpen: isOpen });
          break;
        }

        case MSG.ENSURE_MAXIMIZED: {
          const { wallpaperWindowId } = await getSessionState();
          const win = await safeGetWindow(wallpaperWindowId);
          if (win && win.state === 'normal') {
            await chrome.windows.update(win.id, { state: 'maximized' });
            await dropFocusFromWallpaper(false);
          }
          sendResponse({ ok: true });
          break;
        }

        case MSG.GET_STATE:
          sendResponse(await getFullState());
          break;

        case MSG.UPDATE_SETTINGS: {
          const next = await updateSettings(message.patch || {});
          sendResponse({ ok: true, settings: next });
          break;
        }

        case MSG.TOGGLE_PLAYBACK: {
          const current = await getSettings();
          const next = await updateSettings({ isPlaying: !current.isPlaying });
          sendResponse({ ok: true, settings: next });
          break;
        }

        case MSG.SELECT_VIDEO: {
          await setActiveVideoId(message.videoId || null);
          sendResponse({ ok: true });
          break;
        }

        case MSG.PLAYBACK_STATS: {
          await updateSessionState({ playbackStats: message.stats || null });
          sendResponse({ ok: true });
          break;
        }

        default:
          sendResponse({ ok: false, error: 'Unknown message type' });
      }
    } catch (err) {
      sendResponse({ ok: false, error: err?.message || String(err) });
    }
  })();
  return true;
});
