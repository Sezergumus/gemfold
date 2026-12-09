# GemFold

**Nested folders, drag & drop organization, bulk actions, and Chrome Sync for Google Gemini.**

GemFold is an open-source Chrome Manifest V3 extension that adds native-feeling folder management directly inside the `gemini.google.com` sidebar, with automatic Light and Dark theme parity.

## Features

- **Integrated Sidebar Folders:** Mounts cleanly inside Gemini's Recent chats container without interfering with Angular's chat list rendering, matching Gemini's Light and Dark Material 3 tokens automatically.
- **Nested Folders & Colors:** Create folders and unlimited subfolders, rename them, pick from 9 Material color labels, and delete folders safely without touching your actual Gemini conversations.
- **Pointer-Based Drag & Drop:**
  - Drag chats from Recent into folders, across folders, or back to Recent.
  - Reorder chats manually inside folders.
  - Reorder folders, nest folders inside other folders (with cycle prevention), auto-expand collapsed folders on hover, and auto-scroll near list edges.
- **Multi-Select & Bulk Actions:** Enter selection mode from the header, row checkboxes, or `Ctrl/Cmd` / `Shift` click to bulk move, bulk remove from folders, or permanently delete selected chats from Gemini with a live progress modal.
- **Right-Click Context Menu:** Open in new tab, move to folder, remove from folder, select/deselect, or delete from Gemini directly from any chat row (plus keyboard arrow navigation).
- **Hide from Recent Toggle:** Optionally hide categorized chats from the native Recent list below.
- **Material 3 Toolbar Popup:** Quick-assign the active chat, search and jump to any categorized chat across tabs, expand/collapse all folders, override language, and export/import JSON (Merge or Replace) or Markdown.
- **Multi-Account & Chrome Sync:** Isolates folder trees per Google account, splits data into UTF-8 byte-safe `chrome.storage.sync` chunks (with automatic `chrome.storage.local` fallback if quota is exceeded), and never sends data to any third-party server.
- **9 Languages:** Auto-detects or overrides between English, Turkish, Spanish, Portuguese, German, French, Japanese, Korean, and Chinese.

## Privacy & Permissions

GemFold runs 100% locally in your browser with minimal permissions (`storage` and `activeTab`):

- No analytics, telemetry, or external backend requests.
- Account isolation uses a one-way FNV-1a hash of the account label; raw emails are never stored in sync metadata or diagnostics.

## Installation

### Quick Install (No Build Required)

1. Download the latest `gemfold-v*.zip` from [GitHub Releases](https://github.com/Sezergumus/gemfold/releases/latest).
2. Extract the zip file into a folder (for example `gemfold/`).
3. Open `chrome://extensions` in Chrome (or Edge / Brave).
4. Enable **Developer mode** in the top-right corner.
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. Open or reload `https://gemini.google.com`.

### Build from Source

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/Sezergumus/gemfold.git
   cd gemfold
   npm install
   npm run build
   ```
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the generated `dist/` directory.
3. Reload any open `https://gemini.google.com` tabs.

## Development Scripts

- `npm run typecheck` - Run TypeScript type checking (`tsc --noEmit`)
- `npm test` - Run Vitest unit tests
- `npm run build` - Generate extension icons and build `dist/`
- `npm run dev:content` - Watch and rebuild the content script during development

## Disclaimer

GemFold is an independent open-source project and is not affiliated with or endorsed by Google.

## License

Released under the [MIT License](LICENSE).
