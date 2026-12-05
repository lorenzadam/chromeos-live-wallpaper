import { DEFAULT_SESSION_STATE, DEFAULT_SETTINGS } from './constants.js';

const LOCAL_KEYS = {
  SETTINGS: 'settings',
  VIDEOS: 'videos',
  ACTIVE_VIDEO_ID: 'activeVideoId'
};

export async function getSettings() {
  const { [LOCAL_KEYS.SETTINGS]: stored } = await chrome.storage.local.get(LOCAL_KEYS.SETTINGS);
  return { ...DEFAULT_SETTINGS, ...(stored || {}) };
}

export async function updateSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ [LOCAL_KEYS.SETTINGS]: next });
  return next;
}

export async function getVideos() {
  const { [LOCAL_KEYS.VIDEOS]: videos } = await chrome.storage.local.get(LOCAL_KEYS.VIDEOS);
  return Array.isArray(videos) ? videos : [];
}

export async function saveVideos(videos) {
  await chrome.storage.local.set({ [LOCAL_KEYS.VIDEOS]: videos });
  return videos;
}

export async function getActiveVideoId() {
  const { [LOCAL_KEYS.ACTIVE_VIDEO_ID]: activeVideoId = null } =
    await chrome.storage.local.get(LOCAL_KEYS.ACTIVE_VIDEO_ID);
  return activeVideoId;
}

export async function setActiveVideoId(activeVideoId) {
  await chrome.storage.local.set({ [LOCAL_KEYS.ACTIVE_VIDEO_ID]: activeVideoId });
  return activeVideoId;
}

export async function getActiveVideo() {
  const [videos, activeId] = await Promise.all([getVideos(), getActiveVideoId()]);
  if (!videos.length) return null;
  return videos.find((v) => v.id === activeId) || videos[0];
}

export async function getSessionState() {
  const data = await chrome.storage.session.get(Object.keys(DEFAULT_SESSION_STATE));
  return { ...DEFAULT_SESSION_STATE, ...data };
}

export async function updateSessionState(partial) {
  await chrome.storage.session.set(partial);
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value >= 100 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
