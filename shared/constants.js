export const WALLPAPER_PAGE_PATH = 'wallpaper/wallpaper.html';
export const MANAGER_PAGE_PATH = 'manager/manager.html';
export const OPFS_WALLPAPER_DIR = 'wallpapers';
export const BROADCAST_CHANNEL_NAME = 'cros_live_wallpaper_bus';

export const DEFAULT_SETTINGS = Object.freeze({
  language: 'id', // 'id' | 'en'
  isPlaying: true,
  muted: true,
  volume: 0.25,
  playbackRate: 1.0,
  objectFit: 'cover', // 'cover' | 'contain' | 'fill'
  autoStart: true,
  focusDropperEnabled: true,
  focusDropperMode: 'refocus-last', // 'refocus-last' | 'unfocus-only'
  pauseWhenHidden: false
});

export const DEFAULT_SESSION_STATE = Object.freeze({
  wallpaperWindowId: null,
  lastActiveNormalWindowId: null,
  lastFocusDropAt: 0,
  contextMenuOpen: false,
  playbackStats: null
});

export const MSG = Object.freeze({
  OPEN_WALLPAPER: 'OPEN_WALLPAPER',
  CLOSE_WALLPAPER: 'CLOSE_WALLPAPER',
  TOGGLE_WALLPAPER: 'TOGGLE_WALLPAPER',
  OPEN_MANAGER: 'OPEN_MANAGER',
  DROP_FOCUS: 'DROP_FOCUS',
  SET_CONTEXT_MENU_OPEN: 'SET_CONTEXT_MENU_OPEN',
  GET_STATE: 'GET_STATE',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  TOGGLE_PLAYBACK: 'TOGGLE_PLAYBACK',
  SELECT_VIDEO: 'SELECT_VIDEO',
  VIDEO_LIBRARY_UPDATED: 'VIDEO_LIBRARY_UPDATED',
  PLAYBACK_STATS: 'PLAYBACK_STATS',
  ENSURE_MAXIMIZED: 'ENSURE_MAXIMIZED'
});
