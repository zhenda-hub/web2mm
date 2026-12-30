# Web2MM

A browser extension that summarizes webpage content into interactive mind maps. [中文文档](README_ZH.md)

## Features

- **Smart Extraction**: Automatically removes ads, navigation, and sidebar noise to extract clean article text. Also supports user-selected text.
- **AI Summarization**: Calls LLMs to generate hierarchical summaries in Markdown format.
- **Interactive Mind Map**: Real-time rendering with zoom, fold, and drag support. Light/dark theme toggle.
- **AI providers** include Cloudflare Workers AI by default and optional SiliconFlow or OpenRouter with your own key.
- **Free Tier**: Built-in free quota — works out of the box without an API key.
- **Smart Cache**: 24-hour AI response cache to avoid redundant API calls.
- **Open Source**: MITNC-1.0 license. See the [privacy policy](docs/privacy.html) for data processing.

## Install

### From Release (Recommended)

1. Download `web2mm-*-chrome.zip` for Chrome or `web2mm-*-edge.zip` for Edge from [Latest Release](https://github.com/zhenda-hub/web2mm/releases/latest)
2. Unzip the file
3. Open `chrome://extensions` (or `edge://extensions`)
4. Enable **Developer mode** (top right)
5. Click **Load unpacked** and select the unzipped folder

### From Source

```bash
pnpm install
pnpm build
# Load .output/chrome-mv3/ as unpacked extension
```

## Usage

1. Open any article or blog page
2. Click the extension icon to open the side panel
3. Click **Summarize** (full page) or select text first, then click **Summarize Selection**
4. AI generates a mind map automatically

Free mode allows five successful generations per installation per UTC day, subject to shared capacity. Cache hits are free. Up to 12,000 characters are processed by Cloudflare Workers AI. Avoid sensitive content.

Optionally configure your own API key and model in **Settings** to contact your provider directly. Clear the key to return to free mode.

For a local smoke test run `pnpm build`, then `python tests/free_mode.py` with Playwright and Chromium installed. The test mocks external AI calls.

### AI Platforms

| Platform | Description | Recommended Models |
|----------|-------------|-------------------|
| Cloudflare Workers AI | Default free mode | GLM-4.7-Flash |
| SiliconFlow | China-based, some models free | Qwen2.5-7B, DeepSeek-V3 |
| OpenRouter | International, 200+ models | GPT-4o Mini, Gemini Flash, Claude Haiku |

## Tech Stack

| Component | Choice | Notes |
|-----------|--------|-------|
| Framework | [WXT](https://wxt.dev/) | Vite-based extension framework |
| Language | TypeScript | Full type safety |
| Extraction | @mozilla/readability | Same engine as Firefox Reader Mode |
| Mind Map | markmap | Markdown to mind map |
| AI | OpenAI-compatible API | Unified format for both platforms |

## Project Structure

```
src/
├── entrypoints/
│   ├── background.ts          # Service Worker: message routing + AI calls
│   ├── content.ts             # Content Script: page content extraction
│   └── sidepanel/             # Side panel UI
│       ├── index.html
│       ├── main.ts
│       └── style.css
└── lib/
    ├── ai/                    # AI integration (provider, prompt, platforms, models)
    ├── extract/               # Content extraction (readability, selection)
    ├── markmap/               # Mind map rendering
    └── storage/               # Settings persistence
```

## Development

```bash
pnpm dev              # Dev mode with HMR (Chrome)
pnpm build            # Production build
pnpm build -b firefox # Firefox build
pnpm zip              # Package for Chrome Web Store
```

[Release and store automation](docs/dev/publishing.md)

## Links

- **Website**: https://zhenda-hub.github.io/web2mm/
- **Privacy Policy**: https://zhenda-hub.github.io/web2mm/privacy.html
- **Issues**: https://github.com/zhenda-hub/web2mm/issues

## License

MITNC-1.0 (MIT + No Claude) - see [LICENSE](LICENSE).
