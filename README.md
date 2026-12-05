# ChromeOS Live Wallpaper (60 FPS) — Arsitektur 2

Ekstensi Chrome **Manifest V3** untuk memutar wallpaper video `.mp4` **60 FPS** di **ChromeOS** menggunakan arsitektur **Borderless Window (`popup` + `maximized`) + Focus-Dropper** serta **Origin Private File System (OPFS)**.

## Struktur Folder

```text
chromeos-live-wallpaper/
├── manifest.json                 # Konfigurasi Manifest V3, permissions, commands
├── icons/
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── shared/
│   ├── constants.js              # Default settings, message types, channel name
│   ├── storage.js                # Wrapper chrome.storage.local & chrome.storage.session
│   └── opfs.js                   # Streaming write/read OPFS & probe metadata video
├── background/
│   └── service-worker.js         # Siklus jendela popup maximized & mesin Focus-Dropper
├── wallpaper/
│   ├── wallpaper.html            # Kanvas pemutar video borderless
│   ├── wallpaper.css             # GPU compositor layer promotion (translateZ(0))
│   └── wallpaper.js              # OPFS Blob URL, hook Focus-Dropper, telemetri 60 FPS
├── popup/
│   ├── popup.html                # Panel kontrol cepat dari toolbar
│   ├── popup.css
│   └── popup.js
└── manager/
    ├── manager.html              # Halaman upload & pustaka video OPFS (open_in_tab)
    ├── manager.css
    └── manager.js
```

## Cara Kerja Arsitektur 2

1. **Popup + Maximized Window (`Shelf` Tetap Aktif)**:
   - `background/service-worker.js` membuka jendela menggunakan `type: "popup"` dan `state: "maximized"` (`focused: false`).
   - Berbeda dengan `fullscreen`, mode `maximized` tetap menyisakan **ChromeOS Shelf** di bagian bawah layar sehingga aplikasi yang disematkan dan launcher tetap terlihat serta bisa diklik.
2. **Focus-Dropper**:
   - Listener `chrome.windows.onFocusChanged` di Service Worker dan event `focus` / `pointerdown` di `wallpaper.js` mendeteksi jika jendela wallpaper tidak sengaja terklik/terfokus.
   - Ekstensi segera mengembalikan fokus ke jendela aplikasi normal terakhir (`refocus-last`), atau melepas fokus dengan `focused: false` (`unfocus-only`) jika tidak ada jendela lain yang terbuka.
3. **OPFS Streaming + Akselerasi GPU**:
   - Pengunggahan dilakukan di `manager/manager.html` (bukan di action popup, karena dialog file OS menutup action popup).
   - File `.mp4` besar di-stream chunk demi chunk melalui `file.stream().pipeThrough(...).pipeTo(writable)` langsung ke OPFS tanpa menumpuk di RAM.
   - `wallpaper.js` memanggil `fileHandle.getFile()` lalu `URL.createObjectURL(file)` yang dibaca secara *lazy byte-range* oleh dekoder hardware Chromium (VA-API / V4L2) pada layer kompositor GPU (`will-change: transform; transform: translateZ(0)`).

## Cara Memasang di ChromeOS

1. Buka browser Chrome di ChromeOS dan kunjungi `chrome://extensions`.
2. Aktifkan **Developer mode** di pojok kanan atas.
3. Klik **Load unpacked** dan pilih folder `chromeos-live-wallpaper/`.
4. Klik ikon ekstensi di toolbar -> pilih **Kelola & Upload Video (.mp4)** -> seret file `.mp4` 60 FPS Anda.
5. Wallpaper akan terbuka otomatis dalam mode `popup` + `maximized`.

## Shortcut Keyboard Default

- `Alt + Shift + W`: Buka / tutup jendela wallpaper
- `Alt + Shift + P`: Play / Pause video
- `Alt + Shift + D`: Jalankan Focus-Dropper secara manual

## Catatan Codec Video

Untuk akselerasi GPU 60 FPS yang optimal di ChromeOS, gunakan video `.mp4` dengan codec **H.264 (AVC)**, **VP9**, atau **AV1**. File `.mp4` ber-codec HEVC/H.265 bergantung pada dukungan hardware perangkat ChromeOS Anda.
