# Sentenfix

A powerful browser extension that rewrites and corrects your text with AI. Select any text on the web and transform it into different styles using the Groq API.

## Features

- **Three Rewrite Modes**:
  - **Fix**: Corrects spelling and grammar errors
  - **Professional**: Transforms text to be professional and concise
  - **Formal**: Rewrites text in academic, formal tone

- **Multiple Access Points**:
  - **Context Menu**: Right-click on any selected text to rewrite it directly on the page
  - **Popup Interface**: Use the extension popup to manually input and rewrite text
  - **Options Page**: Configure and manage your extension settings

- **Smart Selection Detection**:
  - Works with web page text selections (DOM)
  - Works with form inputs and textareas
  - Seamlessly replaces selected text on the page

- **Persistent Storage**:
  - Saves your API key securely
  - Remembers draft text in the popup
  - Maintains extension enabled/disabled state

## Tech Stack

- **WXT**: Modern web extension framework with hot reload
- **React 19**: UI framework for popup and options pages
- **TypeScript**: Type-safe development
- **Groq API**: Powers the AI text rewriting using `llama-3.3-70b-versatile` model
- **Browser Storage API**: Secure local storage for settings

## Project Structure

```
├── entrypoints/
│   ├── background.ts          # Extension background worker (service worker)
│   ├── content.ts             # Content script for webpage integration
│   └── popup/                 # Popup UI
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.html
│       ├── App.css
│       └── style.css
│   └── options/               # Options page UI
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.html
│       └── style.css
├── utils/
│   ├── openai.ts              # Groq API integration & prompts
│   └── storage.ts             # Storage item definitions
├── public/
│   └── icon/                  # Extension icons
├── wxt.config.ts              # WXT configuration
├── tsconfig.json              # TypeScript configuration
└── package.json               # Dependencies
```

## Getting Started

### Prerequisites

- Node.js 16+ and npm
- A Groq API key from [console.groq.com](https://console.groq.com)

### Installation

1. Clone the repository
   ```bash
   git clone <repository-url>
   cd Sentenfix
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Set your Groq API key in the extension options page after loading

### Development

Start the development server with hot reload:

```bash
npm run dev
```

This will:
- Start a local dev server at `http://localhost:3000`
- Auto-reload your extension as you make changes
- Open the extension in your browser

For Firefox development:
```bash
npm run dev:firefox
```

### Building for Production

Build the extension:

```bash
npm run build
```

Create a zip file for distribution:

```bash
npm run zip
```

For Firefox:
```bash
npm run build:firefox
npm run zip:firefox
```

## How It Works

### Architecture

1. **Background Worker** (`background.ts`):
   - Manages context menus for the three rewrite modes
   - Receives rewrite requests from content scripts and popup
   - Calls the Groq API with the appropriate prompt
   - Sends results back to the requesting page/popup

2. **Content Script** (`content.ts`):
   - Injected into web pages
   - Detects text selections (both DOM and form inputs)
   - Sends selection to background worker
   - Replaces selected text with rewritten version
   - Maintains pending selection state

3. **Popup UI** (`popup/App.tsx`):
   - Manual text input interface
   - Mode selection (Fix, Professional, Formal)
   - Displays rewritten output
   - Saves draft text for later use
   - Toggle to enable/disable the extension

4. **Options Page** (`options/App.tsx`):
   - Configure extension settings
   - Manage API keys
   - Verify API connectivity

### Data Flow

```
User selects text on webpage
    ↓
Content script captures selection
    ↓
Sends message to background worker
    ↓
Background worker calls Groq API with appropriate prompt
    ↓
Receives rewritten text from API
    ↓
Sends result back to content script
    ↓
Content script replaces original selection with rewritten text
```

## Configuration

### Groq API Integration

- **Model**: `llama-3.3-70b-versatile`
- **Temperature**: 0.2 (for consistent, deterministic rewrites)
- **API Endpoint**: `https://api.groq.com/openai/v1/chat/completions`

### Storage Keys

- `local:openai_key`: Your Groq API key
- `local:extension_enabled`: Enable/disable toggle state
- `local:popup_draft`: Draft text saved in popup

## Permissions

The extension requires:
- `storage`: For saving settings and drafts
- `contextMenus`: For right-click menu integration
- `host_permissions`: Access to `https://api.groq.com/*` for API calls

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT
