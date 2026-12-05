export const SUPPORTED_LANGUAGES = Object.freeze(['id', 'en']);
export const DEFAULT_LANGUAGE = 'id';

export const TRANSLATIONS = Object.freeze({
  id: {
    // Common
    langLabel: 'Bahasa',
    langIndonesian: 'Bahasa Indonesia',
    langEnglish: 'English',

    // Popup
    popupTitle: 'Live Wallpaper',
    popupSubtitle: 'Arsitektur 2 • OPFS 60 FPS',
    statusActive: 'Aktif (Popup Max)',
    statusInactive: 'Mati',
    masterToggleTitle: 'Live Wallpaper',
    masterToggleOnDesc: 'Aktif • Mode popup maximized (Shelf tetap aktif)',
    masterToggleOffDesc: 'Nonaktif • Geser toggle untuk mengaktifkan kembali',
    masterToggleAria: 'Aktifkan atau nonaktifkan Live Wallpaper',
    btnEnableWallpaper: 'Aktifkan Wallpaper',
    btnDisableWallpaper: 'Nonaktifkan Wallpaper',
    btnDropFocus: 'Jatuhkan Fokus',
    popupHint:
      'Untuk menghilangkan title bar sambil tetap menjaga panel/Shelf auto-hide saat hover, tekan tombol F4 pada jendela wallpaper. Shortcut: Alt+Shift+W.',
    labelActiveVideo: 'Video Aktif',
    fpsWaiting: '-- FPS',
    fpsDropSuffix: ' • {count} drop',
    noVideoTitle: 'Belum ada video',
    noVideoMeta: 'Unggah file .mp4 melalui Video Manager',
    resAuto: 'Resolusi otomatis',
    btnPlay: 'Play',
    btnPause: 'Pause',
    btnMute: 'Mute',
    btnUnmute: 'Unmute',
    labelVolumeShort: 'Vol',
    labelSpeed: 'Kecepatan',
    speedNormal: '1.0× (Normal)',
    labelScreenFit: 'Skala Layar',
    fitCover: 'Cover (Penuh)',
    fitContain: 'Contain (Utuh)',
    fitFill: 'Fill (Regang)',
    focusDropperTitle: 'Focus-Dropper',
    focusDropperDesc: 'Otomatis lepas fokus saat wallpaper terklik',
    focusStrategyLabel: 'Strategi Focus-Dropper',
    focusStrategyRefocus: 'Kembalikan ke Jendela Terakhir',
    focusStrategyUnfocus: 'Lepas Fokus Saja (Tetap di Desktop)',
    ecoPauseTitle: 'Eco-Pause saat Tertutup',
    ecoPauseDesc: 'Jeda video saat tertutup jendela penuh',
    autostartTitle: 'Auto-Start ChromeOS',
    autostartDesc: 'Jalankan otomatis saat sesi dimulai',
    btnOpenManager: 'Kelola & Upload Video (.mp4)',
    developerCreditLabel: 'Dikembangkan oleh',
    errPrefix: 'Error: {msg}',
    failPrefix: 'Gagal: {msg}',

    // Wallpaper window & context menu
    wallpaperDocTitle: 'ChromeOS Live Wallpaper',
    wallpaperVideoAria: 'Wallpaper Video Langsung',
    emptyBadge: 'Arsitektur 2 • OPFS 60 FPS',
    emptyTitle: 'Belum Ada Video Wallpaper',
    emptyDesc:
      'Unggah file .mp4 60 FPS langsung ke Origin Private File System (OPFS) untuk pemutaran akselerasi GPU tanpa membebani RAM.',
    btnOpenVideoManager: 'Buka Video Manager',
    btnManageVideo: 'Kelola Video',
    opfsFileMissing:
      'File OPFS "{name}" tidak ditemukan. Unggah ulang di Video Manager.',
    unsupportedCodec:
      'Codec video tidak didukung atau file rusak. Gunakan MP4 (H.264 / VP9 / AV1).',
    ctxOpenManager: 'Buka Wallpaper Manager',

    // Manager
    managerDocTitle: 'Video Manager • ChromeOS Live Wallpaper (OPFS)',
    managerEyebrow: 'Arsitektur 2 • Borderless Window + Focus-Dropper',
    managerHeading: 'OPFS Video Wallpaper Manager',
    btnOpenWallpaper: 'Buka Wallpaper',
    btnCloseWallpaper: 'Tutup Wallpaper',
    dropzoneAria: 'Unggah video MP4 ke OPFS',
    dropzoneTitle: 'Seret & Lepas file video .mp4 60 FPS ke sini',
    dropzoneDesc:
      'File disalin secara streaming langsung ke Origin Private File System (OPFS) tanpa memuat seluruh file ke RAM, lalu diputar dengan akselerasi GPU.',
    btnChooseFiles: 'Pilih File Video dari ChromeOS Files',
    opfsWriting: 'Menulis ke OPFS...',
    opfsStreaming: 'Streaming ke OPFS ({index}/{total}): {name}',
    opfsDone: 'Selesai disimpan ke OPFS!',
    opfsFailed: 'Gagal menyimpan ke OPFS: {msg}',
    opfsUnsupportedFile: 'Format file tidak didukung. Pilih file .mp4 atau .webm.',
    storageLabel: 'Penyimpanan OPFS:',
    storageCalculating: 'Menghitung...',
    storageUsageText: '{usage} terpakai',
    storageQuotaText: ' / {quota} kuota',
    btnCleanupOrphans: 'Bersihkan File Yatim',
    cleanupRemoved: 'Berhasil menghapus {count} file yatim dari OPFS.',
    cleanupClean: 'OPFS sudah bersih, tidak ada file yatim.',
    libraryTitle: 'Koleksi Wallpaper',
    playerChipActive: 'Player: Aktif',
    playerChipOff: 'Player: Mati',
    playerChipFps: 'Player: {fps} FPS',
    libraryEmpty:
      'Belum ada video tersimpan di OPFS. Pilih atau seret file .mp4 di atas untuk memulai.',
    badgeActive: 'AKTIF',
    resUnknown: 'Resolusi tidak diketahui',
    btnInUse: 'Sedang Dipakai',
    btnSetWallpaper: 'Jadikan Wallpaper',
    btnDelete: 'Hapus',
    failOpenWallpaper: 'Gagal membuka wallpaper: {msg}',
    infoOpfsTitle: 'Mengapa OPFS + Blob URL?',
    infoOpfsDesc:
      'FileSystemFileHandle.getFile() membaca file langsung dari disk sandbox OPFS secara lazy byte-range. Ekstensi tidak menyimpan buffer gigabita di memori JS, dan dekoder video hardware ChromeOS memutar frame 60 FPS secara mulus.',
    infoWindowTitle: 'Popup Maximized + Shelf Aktif',
    infoWindowDesc:
      'Jendela wallpaper dibuka dengan type: "popup" dan state: "maximized". Berbeda dengan fullscreen, mode ini menyisakan area Shelf ChromeOS di bagian bawah agar tetap terlihat dan bisa diklik kapan saja.',
    infoShortcutsTitle: 'Shortcut & Klik Kanan',
    infoShortcutsDesc:
      'Klik kanan pada desktop wallpaper untuk membuka Wallpaper Manager, atau gunakan Alt+Shift+W (Buka/Tutup), Alt+Shift+P (Play/Pause), Alt+Shift+D (Focus-Dropper).',
    deleteDialogTitle: 'Hapus Video dari OPFS?',
    deleteDialogDefault: 'Video akan dihapus permanen dari penyimpanan ekstensi.',
    deleteDialogConfirmText: 'Hapus "{name}" ({size}) dari OPFS?',
    btnCancel: 'Batal',
    btnConfirmDelete: 'Hapus'
  },

  en: {
    // Common
    langLabel: 'Language',
    langIndonesian: 'Bahasa Indonesia',
    langEnglish: 'English',

    // Popup
    popupTitle: 'Live Wallpaper',
    popupSubtitle: 'Architecture 2 • OPFS 60 FPS',
    statusActive: 'Active (Popup Max)',
    statusInactive: 'Off',
    masterToggleTitle: 'Live Wallpaper',
    masterToggleOnDesc: 'On • Maximized popup mode (Shelf stays clickable)',
    masterToggleOffDesc: 'Off • Flip toggle to re-enable wallpaper',
    masterToggleAria: 'Enable or disable Live Wallpaper',
    btnEnableWallpaper: 'Enable Wallpaper',
    btnDisableWallpaper: 'Disable Wallpaper',
    btnDropFocus: 'Drop Focus',
    popupHint:
      'To hide the title bar while keeping Shelf hover auto-hide, press F4 on the wallpaper window. Shortcut: Alt+Shift+W.',
    labelActiveVideo: 'Active Video',
    fpsWaiting: '-- FPS',
    fpsDropSuffix: ' • {count} drop',
    noVideoTitle: 'No video selected',
    noVideoMeta: 'Upload an .mp4 file via Video Manager',
    resAuto: 'Auto resolution',
    btnPlay: 'Play',
    btnPause: 'Pause',
    btnMute: 'Mute',
    btnUnmute: 'Unmute',
    labelVolumeShort: 'Vol',
    labelSpeed: 'Speed',
    speedNormal: '1.0× (Normal)',
    labelScreenFit: 'Screen Fit',
    fitCover: 'Cover (Fill Screen)',
    fitContain: 'Contain (Fit Inside)',
    fitFill: 'Fill (Stretch)',
    focusDropperTitle: 'Focus-Dropper',
    focusDropperDesc: 'Automatically release focus when wallpaper is clicked',
    focusStrategyLabel: 'Focus-Dropper Strategy',
    focusStrategyRefocus: 'Restore Last Active Window',
    focusStrategyUnfocus: 'Drop Focus Only (Stay on Desktop)',
    ecoPauseTitle: 'Eco-Pause When Covered',
    ecoPauseDesc: 'Pause video while covered by fullscreen/maximized apps',
    autostartTitle: 'ChromeOS Auto-Start',
    autostartDesc: 'Launch automatically when ChromeOS session starts',
    btnOpenManager: 'Manage & Upload Videos (.mp4)',
    developerCreditLabel: 'Developed by',
    errPrefix: 'Error: {msg}',
    failPrefix: 'Failed: {msg}',

    // Wallpaper window & context menu
    wallpaperDocTitle: 'ChromeOS Live Wallpaper',
    wallpaperVideoAria: 'Live Video Wallpaper',
    emptyBadge: 'Architecture 2 • OPFS 60 FPS',
    emptyTitle: 'No Wallpaper Video Yet',
    emptyDesc:
      'Upload a 60 FPS .mp4 file directly into the Origin Private File System (OPFS) for GPU-accelerated playback without bloating extension RAM.',
    btnOpenVideoManager: 'Open Video Manager',
    btnManageVideo: 'Manage Videos',
    opfsFileMissing:
      'OPFS file "{name}" was not found. Please re-upload it in Video Manager.',
    unsupportedCodec:
      'Unsupported video codec or corrupted file. Use MP4 (H.264 / VP9 / AV1).',
    ctxOpenManager: 'Open Wallpaper Manager',

    // Manager
    managerDocTitle: 'Video Manager • ChromeOS Live Wallpaper (OPFS)',
    managerEyebrow: 'Architecture 2 • Borderless Window + Focus-Dropper',
    managerHeading: 'OPFS Video Wallpaper Manager',
    btnOpenWallpaper: 'Open Wallpaper',
    btnCloseWallpaper: 'Close Wallpaper',
    dropzoneAria: 'Upload MP4 video to OPFS',
    dropzoneTitle: 'Drag & Drop a 60 FPS .mp4 video file here',
    dropzoneDesc:
      'Files are streamed directly into the Origin Private File System (OPFS) without loading the entire video into RAM, then decoded with GPU acceleration.',
    btnChooseFiles: 'Choose Video from ChromeOS Files',
    opfsWriting: 'Writing to OPFS...',
    opfsStreaming: 'Streaming to OPFS ({index}/{total}): {name}',
    opfsDone: 'Saved to OPFS!',
    opfsFailed: 'Failed to save to OPFS: {msg}',
    opfsUnsupportedFile: 'Unsupported file format. Please choose an .mp4 or .webm file.',
    storageLabel: 'OPFS Storage:',
    storageCalculating: 'Calculating...',
    storageUsageText: '{usage} used',
    storageQuotaText: ' / {quota} quota',
    btnCleanupOrphans: 'Clean Orphan Files',
    cleanupRemoved: 'Removed {count} orphan file(s) from OPFS.',
    cleanupClean: 'OPFS is clean — no orphan files found.',
    libraryTitle: 'Wallpaper Library',
    playerChipActive: 'Player: Active',
    playerChipOff: 'Player: Off',
    playerChipFps: 'Player: {fps} FPS',
    libraryEmpty:
      'No videos stored in OPFS yet. Choose or drop an .mp4 file above to get started.',
    badgeActive: 'ACTIVE',
    resUnknown: 'Unknown resolution',
    btnInUse: 'Currently Active',
    btnSetWallpaper: 'Set as Wallpaper',
    btnDelete: 'Delete',
    failOpenWallpaper: 'Failed to open wallpaper: {msg}',
    infoOpfsTitle: 'Why OPFS + Blob URL?',
    infoOpfsDesc:
      'FileSystemFileHandle.getFile() reads lazily by byte-range straight from OPFS disk storage. The extension avoids multi-GB JS memory buffers while ChromeOS hardware video decoders render smooth 60 FPS frames.',
    infoWindowTitle: 'Maximized Popup + Active Shelf',
    infoWindowDesc:
      'The wallpaper window opens with type: "popup" and state: "maximized". Unlike fullscreen, this keeps the bottom ChromeOS Shelf visible and clickable at all times.',
    infoShortcutsTitle: 'Shortcuts & Right-Click',
    infoShortcutsDesc:
      'Right-click the wallpaper desktop to open Wallpaper Manager, or press Alt+Shift+W (Open/Close), Alt+Shift+P (Play/Pause), Alt+Shift+D (Focus-Dropper).',
    deleteDialogTitle: 'Delete Video from OPFS?',
    deleteDialogDefault: 'This video will be permanently removed from extension storage.',
    deleteDialogConfirmText: 'Delete "{name}" ({size}) from OPFS?',
    btnCancel: 'Cancel',
    btnConfirmDelete: 'Delete'
  }
});

export function normalizeLanguage(lang) {
  return SUPPORTED_LANGUAGES.includes(lang) ? lang : DEFAULT_LANGUAGE;
}

export function t(lang, key, params = {}) {
  const code = normalizeLanguage(lang);
  const template =
    TRANSLATIONS[code]?.[key] ??
    TRANSLATIONS[DEFAULT_LANGUAGE]?.[key] ??
    key;

  return String(template).replace(/\{(\w+)\}/g, (match, token) =>
    Object.prototype.hasOwnProperty.call(params, token) ? String(params[token]) : match
  );
}

export function applyTranslations(root, lang) {
  const code = normalizeLanguage(lang);
  if (root?.documentElement) {
    root.documentElement.lang = code;
  }

  const scope = root || document;
  for (const el of scope.querySelectorAll('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(code, key);
    }
  }
  for (const el of scope.querySelectorAll('[data-i18n-title]')) {
    const key = el.getAttribute('data-i18n-title');
    if (key) {
      el.setAttribute('title', t(code, key));
    }
  }
  for (const el of scope.querySelectorAll('[data-i18n-aria]')) {
    const key = el.getAttribute('data-i18n-aria');
    if (key) {
      el.setAttribute('aria-label', t(code, key));
    }
  }
}
