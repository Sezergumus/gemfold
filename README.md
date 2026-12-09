# Gemini Folders

Chrome Manifest V3 extension that adds **nested folders**, **drag & drop** organization, **bulk actions**, and **right-click context menus** to Google Gemini (`gemini.google.com`).

## Features
- **Integrated Sidebar View:** Mounts directly inside Gemini's Recent chats section and automatically matches Gemini's Light and Dark themes.
- **Nested Folders:** Create folders and unlimited subfolders, rename, assign Material colors, and delete folders safely without touching actual Gemini chats.
- **Drag & Drop:**
  - Drag chats from Recent into folders, across folders, or back to Recent.
  - Manually reorder chats inside folders.
  - Reorder folders, nest folders inside other folders (with cycle protection), auto-expand collapsed folders on hover, and auto-scroll near list edges.
- **Multi-Select & Bulk Actions:** Toggle bulk select mode from the header, use checkboxes or `Ctrl/Cmd` / `Shift` click, and use the floating bottom toolbar to bulk move, bulk remove from folders, or permanently delete selected chats from Gemini.
- **Right-Click Context Menu:** Open in new tab, Move to folder, Remove from folder, Select/Deselect, or Delete from Gemini.
- **Hide from Recent Toggle:** Optionally hide categorized chats from the native Recent list below.
- **Multi-Account & Chrome Sync:** Isolates folders per Google account, chunks state safely within `chrome.storage.sync` (with automatic `local` fallback on quota overflow), and supports JSON Export/Import via the toolbar popup.
- **Multilingual UI:** Automatically matches Gemini's interface language across English, Turkish, Spanish, Portuguese, German, French, Japanese, Korean, and Chinese.

## Load Unpacked in Chrome
1. Install dependencies and build:
   ```bash
   npm install
   npm run build
   ```
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the generated `dist/` folder.
5. Reload any open `https://gemini.google.com` tabs.

## Development Scripts
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run Vitest unit tests
- `npm run build` — Generate extension icons and build `dist/`
- `npm run dev:content` — Watch and rebuild the content script during development
