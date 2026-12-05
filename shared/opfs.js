import { OPFS_WALLPAPER_DIR } from './constants.js';

/**
 * Returns the dedicated OPFS directory for stored wallpaper videos.
 * OPFS is shared across all extension pages under chrome-extension://<id>.
 */
export async function getWallpaperDirectory() {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(OPFS_WALLPAPER_DIR, { create: true });
}

/**
 * Streams a large File directly into OPFS without loading the full video into RAM.
 *
 * @param {File} file
 * @param {string} targetFileName
 * @param {(bytesWritten: number, totalBytes: number) => void} [onProgress]
 */
export async function saveVideoToOpfs(file, targetFileName, onProgress) {
  const dir = await getWallpaperDirectory();
  const fileHandle = await dir.getFileHandle(targetFileName, { create: true });
  const writable = await fileHandle.createWritable();

  let bytesWritten = 0;
  const totalBytes = file.size || 0;

  const progressStream = new TransformStream({
    transform(chunk, controller) {
      bytesWritten += chunk.byteLength;
      if (typeof onProgress === 'function') {
        onProgress(bytesWritten, totalBytes);
      }
      controller.enqueue(chunk);
    }
  });

  try {
    await file.stream().pipeThrough(progressStream).pipeTo(writable);
  } catch (err) {
    // Clean up any partial file if streaming fails or aborts.
    try {
      await writable.abort();
    } catch {
      // Ignore abort errors when pipeTo already closed the writable.
    }
    try {
      await dir.removeEntry(targetFileName);
    } catch {
      // Ignore cleanup errors.
    }
    throw err;
  }

  return fileHandle;
}

/**
 * Returns a disk-backed File reference from OPFS.
 * Passing this File to URL.createObjectURL() lets Chromium stream byte-ranges
 * straight from disk to the GPU hardware decoder without buffering into RAM.
 *
 * @param {string} fileName
 * @returns {Promise<File|null>}
 */
export async function getVideoFileFromOpfs(fileName) {
  if (!fileName) return null;
  try {
    const dir = await getWallpaperDirectory();
    const fileHandle = await dir.getFileHandle(fileName, { create: false });
    return await fileHandle.getFile();
  } catch (err) {
    if (err?.name === 'NotFoundError') {
      return null;
    }
    throw err;
  }
}

/**
 * Deletes a stored video file from OPFS.
 *
 * @param {string} fileName
 */
export async function deleteVideoFromOpfs(fileName) {
  if (!fileName) return;
  try {
    const dir = await getWallpaperDirectory();
    await dir.removeEntry(fileName);
  } catch (err) {
    if (err?.name !== 'NotFoundError') {
      throw err;
    }
  }
}

/**
 * Removes OPFS files that are no longer referenced in metadata.
 *
 * @param {Set<string>} validFileNames
 */
export async function cleanupOrphanOpfsFiles(validFileNames) {
  const dir = await getWallpaperDirectory();
  const toDelete = [];
  for await (const [name, handle] of dir.entries()) {
    if (handle.kind === 'file' && !validFileNames.has(name)) {
      toDelete.push(name);
    }
  }
  await Promise.all(toDelete.map((name) => dir.removeEntry(name).catch(() => {})));
  return toDelete.length;
}

/**
 * Estimates extension origin storage usage and available quota.
 */
export async function getStorageEstimate() {
  if (!navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}

/**
 * Probes resolution and duration from a File without copying it into memory.
 *
 * @param {File} file
 * @returns {Promise<{ width: number, height: number, duration: number }>}
 */
export async function probeVideoMetadata(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    let settled = false;

    const finish = (meta) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(meta);
    };

    const timer = setTimeout(() => {
      finish({ width: 0, height: 0, duration: 0 });
    }, 4000);

    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      finish({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        duration: Number.isFinite(video.duration) ? video.duration : 0
      });
    };
    video.onerror = () => {
      finish({ width: 0, height: 0, duration: 0 });
    };
    video.src = url;
  });
}
