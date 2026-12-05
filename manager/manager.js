import { BROADCAST_CHANNEL_NAME, MSG } from '../shared/constants.js';
import { applyTranslations, normalizeLanguage, t } from '../shared/i18n.js';
import {
  cleanupOrphanOpfsFiles,
  deleteVideoFromOpfs,
  getStorageEstimate,
  probeVideoMetadata,
  saveVideoToOpfs
} from '../shared/opfs.js';
import {
  formatBytes,
  formatDuration,
  getActiveVideoId,
  getVideos,
  saveVideos,
  setActiveVideoId
} from '../shared/storage.js';

const languageSelect = document.getElementById('language-select');
const toggleWallpaperBtn = document.getElementById('toggle-wallpaper-btn');
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const chooseFileBtn = document.getElementById('choose-file-btn');
const uploadProgressBox = document.getElementById('upload-progress-box');
const uploadStatusText = document.getElementById('upload-status-text');
const uploadPercentText = document.getElementById('upload-percent-text');
const uploadProgressFill = document.getElementById('upload-progress-fill');
const storageUsageText = document.getElementById('storage-usage-text');
const cleanupOrphansBtn = document.getElementById('cleanup-orphans-btn');
const videoCountEl = document.getElementById('video-count');
const liveFpsChip = document.getElementById('live-fps-chip');
const videoGrid = document.getElementById('video-grid');
const libraryEmpty = document.getElementById('library-empty');
const deleteDialog = document.getElementById('delete-dialog');
const deleteDialogText = document.getElementById('delete-dialog-text');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

const bus = new BroadcastChannel(BROADCAST_CHANNEL_NAME);

let pendingDeleteVideo = null;
let isUploading = false;
let currentLang = 'id';

function buildOpfsFileName(originalName) {
  const extMatch = originalName.match(/\.([a-z0-9]{2,5})$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
  return `${crypto.randomUUID()}.${ext}`;
}

function isSupportedVideoFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|mkv)$/i.test(file.name);
}

async function refreshStorageUsage() {
  const { usage, quota } = await getStorageEstimate();
  const usagePart = t(currentLang, 'storageUsageText', { usage: formatBytes(usage) });
  const quotaPart =
    quota > 0 ? t(currentLang, 'storageQuotaText', { quota: formatBytes(quota) }) : '';
  storageUsageText.textContent = `${usagePart}${quotaPart}`;
}

function createVideoCard(video, isActive) {
  const card = document.createElement('article');
  card.className = 'video-card';
  card.dataset.active = String(isActive);

  const head = document.createElement('div');
  head.className = 'video-card-head';

  const title = document.createElement('h3');
  title.className = 'video-title';
  title.textContent = video.name;
  head.appendChild(title);

  if (isActive) {
    const tag = document.createElement('span');
    tag.className = 'active-tag';
    tag.textContent = t(currentLang, 'badgeActive');
    head.appendChild(tag);
  }

  const specs = document.createElement('div');
  specs.className = 'video-specs';
  const resText =
    video.width && video.height
      ? `${video.width}×${video.height}`
      : t(currentLang, 'resUnknown');
  specs.textContent = `${resText} • ${formatDuration(video.duration)} • ${formatBytes(video.size)}`;

  const actions = document.createElement('div');
  actions.className = 'video-actions';

  const selectBtn = document.createElement('button');
  selectBtn.type = 'button';
  selectBtn.className = isActive ? 'btn btn-secondary' : 'btn btn-primary';
  selectBtn.textContent = t(currentLang, isActive ? 'btnInUse' : 'btnSetWallpaper');
  selectBtn.disabled = isActive;
  selectBtn.addEventListener('click', async () => {
    try {
      await setActiveVideoId(video.id);
      bus.postMessage({ type: MSG.VIDEO_LIBRARY_UPDATED });
      const state = await chrome.runtime.sendMessage({ type: MSG.GET_STATE });
      if (!state?.isWallpaperOpen) {
        const openRes = await chrome.runtime.sendMessage({ type: MSG.OPEN_WALLPAPER });
        if (openRes && openRes.ok === false) {
          throw new Error(openRes.error || openRes.reason || 'Failed');
        }
      }
      await renderLibrary();
    } catch (err) {
      uploadProgressBox.hidden = false;
      uploadStatusText.textContent = t(currentLang, 'failOpenWallpaper', {
        msg: err?.message || err
      });
      uploadPercentText.textContent = 'Error';
      uploadProgressFill.style.width = '0%';
    }
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger';
  deleteBtn.textContent = t(currentLang, 'btnDelete');
  deleteBtn.addEventListener('click', () => {
    pendingDeleteVideo = video;
    deleteDialogText.textContent = t(currentLang, 'deleteDialogConfirmText', {
      name: video.name,
      size: formatBytes(video.size)
    });
    deleteDialog.showModal();
  });

  actions.append(selectBtn, deleteBtn);
  card.append(head, specs, actions);
  return card;
}

async function renderLibrary() {
  const [videos, activeId, state] = await Promise.all([
    getVideos(),
    getActiveVideoId(),
    chrome.runtime.sendMessage({ type: MSG.GET_STATE })
  ]);

  currentLang = normalizeLanguage(state?.settings?.language);
  applyTranslations(document, currentLang);
  document.title = t(currentLang, 'managerDocTitle');
  languageSelect.value = currentLang;

  const effectiveActiveId = activeId || videos[0]?.id || null;
  videoCountEl.textContent = String(videos.length);
  videoGrid.replaceChildren();

  if (videos.length === 0) {
    libraryEmpty.hidden = false;
  } else {
    libraryEmpty.hidden = true;
    for (const video of videos) {
      videoGrid.appendChild(createVideoCard(video, video.id === effectiveActiveId));
    }
  }

  const isOpen = Boolean(state?.isWallpaperOpen);
  toggleWallpaperBtn.textContent = t(
    currentLang,
    isOpen ? 'btnCloseWallpaper' : 'btnOpenWallpaper'
  );
  if (isOpen && state?.playbackStats) {
    liveFpsChip.textContent = t(currentLang, 'playerChipFps', {
      fps: state.playbackStats.fps.toFixed(1)
    });
  } else {
    liveFpsChip.textContent = t(
      currentLang,
      isOpen ? 'playerChipActive' : 'playerChipOff'
    );
  }

  await refreshStorageUsage();
}

async function handleFiles(fileList) {
  if (isUploading) return;
  const files = Array.from(fileList || []).filter(isSupportedVideoFile);
  if (files.length === 0) {
    uploadProgressBox.hidden = false;
    uploadStatusText.textContent = t(currentLang, 'opfsUnsupportedFile');
    uploadPercentText.textContent = '';
    uploadProgressFill.style.width = '0%';
    return;
  }

  isUploading = true;
  uploadProgressBox.hidden = false;

  try {
    let videos = await getVideos();
    let lastUploadedId = null;

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const opfsFileName = buildOpfsFileName(file.name);
      const id = crypto.randomUUID();

      uploadStatusText.textContent = t(currentLang, 'opfsStreaming', {
        index: i + 1,
        total: files.length,
        name: file.name
      });
      uploadPercentText.textContent = '0%';
      uploadProgressFill.style.width = '0%';

      await saveVideoToOpfs(file, opfsFileName, (written, total) => {
        const pct = total > 0 ? Math.min(100, Math.round((written / total) * 100)) : 100;
        uploadPercentText.textContent = `${pct}% (${formatBytes(written)})`;
        uploadProgressFill.style.width = `${pct}%`;
      });

      const meta = await probeVideoMetadata(file);
      const entry = {
        id,
        name: file.name,
        fileName: opfsFileName,
        size: file.size,
        type: file.type || 'video/mp4',
        width: meta.width,
        height: meta.height,
        duration: meta.duration,
        addedAt: Date.now()
      };

      videos = [entry, ...videos];
      lastUploadedId = id;
    }

    await saveVideos(videos);
    if (lastUploadedId) {
      await setActiveVideoId(lastUploadedId);
    }

    bus.postMessage({ type: MSG.VIDEO_LIBRARY_UPDATED });

    const state = await chrome.runtime.sendMessage({ type: MSG.GET_STATE });
    if (!state?.isWallpaperOpen) {
      const openRes = await chrome.runtime.sendMessage({ type: MSG.OPEN_WALLPAPER });
      if (openRes && openRes.ok === false) {
        throw new Error(openRes.error || openRes.reason || 'Failed');
      }
    }

    uploadStatusText.textContent = t(currentLang, 'opfsDone');
    uploadPercentText.textContent = '100%';
    uploadProgressFill.style.width = '100%';
    await renderLibrary();
  } catch (err) {
    uploadStatusText.textContent = t(currentLang, 'opfsFailed', {
      msg: err?.message || err
    });
    uploadPercentText.textContent = 'Error';
  } finally {
    isUploading = false;
    fileInput.value = '';
  }
}

// --- Event Listeners ---

languageSelect.addEventListener('change', async (e) => {
  const nextLang = normalizeLanguage(e.target.value);
  await chrome.runtime.sendMessage({
    type: MSG.UPDATE_SETTINGS,
    patch: { language: nextLang }
  });
  await renderLibrary();
});

chooseFileBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  fileInput.click();
});

dropzone.addEventListener('click', () => {
  fileInput.click();
});

dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.dataset.dragover = 'true';
});

dropzone.addEventListener('dragleave', () => {
  dropzone.dataset.dragover = 'false';
});

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.dataset.dragover = 'false';
  if (e.dataTransfer?.files?.length) {
    handleFiles(e.dataTransfer.files);
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files?.length) {
    handleFiles(fileInput.files);
  }
});

toggleWallpaperBtn.addEventListener('click', async () => {
  toggleWallpaperBtn.disabled = true;
  try {
    const res = await chrome.runtime.sendMessage({ type: MSG.TOGGLE_WALLPAPER });
    if (res && res.ok === false) {
      uploadProgressBox.hidden = false;
      uploadStatusText.textContent = t(currentLang, 'failOpenWallpaper', {
        msg: res.error || res.reason
      });
      uploadPercentText.textContent = 'Error';
      uploadProgressFill.style.width = '0%';
    }
    await renderLibrary();
  } finally {
    toggleWallpaperBtn.disabled = false;
  }
});

cleanupOrphansBtn.addEventListener('click', async () => {
  const videos = await getVideos();
  const validNames = new Set(videos.map((v) => v.fileName));
  const removedCount = await cleanupOrphanOpfsFiles(validNames);
  await refreshStorageUsage();
  uploadProgressBox.hidden = false;
  uploadStatusText.textContent =
    removedCount > 0
      ? t(currentLang, 'cleanupRemoved', { count: removedCount })
      : t(currentLang, 'cleanupClean');
  uploadPercentText.textContent = '';
  uploadProgressFill.style.width = '100%';
});

confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteVideo) return;
  const target = pendingDeleteVideo;
  pendingDeleteVideo = null;

  await deleteVideoFromOpfs(target.fileName);
  const videos = await getVideos();
  const remaining = videos.filter((v) => v.id !== target.id);
  await saveVideos(remaining);

  const currentActiveId = await getActiveVideoId();
  if (currentActiveId === target.id) {
    await setActiveVideoId(remaining[0]?.id || null);
  }

  bus.postMessage({ type: MSG.VIDEO_LIBRARY_UPDATED });
  await renderLibrary();
});

deleteDialog.addEventListener('close', () => {
  if (deleteDialog.returnValue !== 'confirm') {
    pendingDeleteVideo = null;
  }
});

bus.addEventListener('message', (event) => {
  if (event.data?.type === MSG.PLAYBACK_STATS && event.data.stats) {
    liveFpsChip.textContent = t(currentLang, 'playerChipFps', {
      fps: event.data.stats.fps.toFixed(1)
    });
    toggleWallpaperBtn.textContent = t(currentLang, 'btnCloseWallpaper');
  }
});

chrome.storage.onChanged.addListener(() => {
  renderLibrary().catch(() => {});
});

window.addEventListener('pagehide', () => {
  bus.close();
});

document.addEventListener('DOMContentLoaded', () => {
  renderLibrary().catch(() => {});
});
