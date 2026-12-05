# ChromeOS Live Wallpaper (60 FPS) — Architecture 2

A **Manifest V3** Chrome Extension for playing **60 FPS** `.mp4` video wallpapers on **ChromeOS** using the **Borderless Window (`popup` + `maximized`) + Focus-Dropper** architecture and the **Origin Private File System (OPFS)**.

## Folder Structure

```text
chromeos-live-wallpaper/
├── manifest.json                 # Manifest V3 config, permissions, keyboard commands
├── icons/
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── shared/
│   ├── constants.js              # Default settings, message types, BroadcastChannel name
│   ├── i18n.js                   # Multi-language dictionary (Indonesian & English)
│   ├── opfs.js                   # Streaming OPFS read/write & video metadata probing
│   └── storage.js                # chrome.storage.local & chrome.storage.session helpers
├── background/
│   └── service-worker.js         # Maximized popup lifecycle & Focus-Dropper engine
├── wallpaper/
│   ├── wallpaper.html            # Borderless video player canvas & right-click menu
│   ├── wallpaper.css             # GPU compositor layer promotion & pastel B/W menu
│   └── wallpaper.js              # OPFS Blob URL playback, Focus-Dropper hooks, FPS stats
├── popup/
│   ├── popup.html                # Toolbar quick-control popup with ON/OFF toggle
│   ├── popup.css
│   └── popup.js
└── manager/
    ├── manager.html              # Dedicated OPFS video upload & library tab (open_in_tab)
    ├── manager.css
    └── manager.js
```

## How Architecture 2 Works

1. **Maximized Popup Window (`Shelf` Remains Active)**:
   - `background/service-worker.js` launches the wallpaper window with `type: "popup"` and `state: "maximized"` so the bottom **ChromeOS Shelf** remains visible and clickable.
   - To hide the ChromeOS window title bar while preserving bottom-edge hover auto-hide for the Shelf, press the **`F4`** (Fullscreen) key on the wallpaper window.
2. **Focus-Dropper**:
   - `chrome.windows.onFocusChanged` in the service worker and `focus` / `pointerdown` handlers in `wallpaper/wallpaper.js` detect accidental clicks on the wallpaper window.
   - Focus is immediately returned to the last active normal window (`refocus-last`) or released (`unfocus-only`), while keeping right-click context menu interactions flicker-free.
3. **OPFS Streaming + GPU Acceleration**:
   - Large `.mp4` files are uploaded in `manager/manager.html` (opened in a browser tab so OS file dialogs never close the action popup) and streamed directly to OPFS via `file.stream().pipeThrough(...).pipeTo(writable)` without loading the entire video into RAM.
   - `wallpaper.js` obtains a disk-backed `File` handle via `fileHandle.getFile()` and passes `URL.createObjectURL(file)` to `<video>`, allowing Chromium's hardware decoder (VA-API / V4L2) to render 60 FPS frames on a promoted GPU compositor layer (`transform: translateZ(0); will-change: transform`).
4. **Right-Click Desktop Menu & Multi-Language**:
   - Right-click anywhere on the wallpaper desktop to open the pastel black-and-white **Open Wallpaper Manager** menu.
   - Switch between **Bahasa Indonesia** and **English** in real time from either the toolbar popup or the Video Manager.

## Installation on ChromeOS

1. Open Chrome on ChromeOS and navigate to `chrome://extensions`.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the `chromeos-live-wallpaper/` folder.
4. Click the extension icon in the toolbar, open **Manage & Upload Videos (.mp4)**, and drag & drop your 60 FPS `.mp4` video.
5. Use the **Live Wallpaper** toggle in the popup to turn the wallpaper on or off anytime (even after closing it from the Shelf).

## Default Keyboard Shortcuts

- `Alt + Shift + W`: Open / close the live wallpaper window
- `Alt + Shift + P`: Play / pause wallpaper playback
- `Alt + Shift + D`: Manually trigger Focus-Dropper

## Video Codec Notes

For optimal 60 FPS GPU hardware acceleration on ChromeOS, use `.mp4` videos encoded with **H.264 (AVC)**, **VP9**, or **AV1**. HEVC/H.265 support depends on your specific ChromeOS device's hardware decoder.

## Credits

Developed by **Lorenz Adam Damara**.
