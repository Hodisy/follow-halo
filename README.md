# Follow Halo

<div align="center">
  <img src="./documentation/halo-floating.gif" alt="Halo" width="120" />

**An intelligent Chrome extension that guides users through web interfaces using AI**

[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome)](https://github.com)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js)](https://vuejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

</div>

---

## Overview

Follow Halo combines local AI (Chrome's Gemini Nano) and cloud AI (Google Gemini) to provide **privacy-first, step-by-step guidance** within any web application. Instead of automating tasks, Halo teaches users by showing exactly where to click, what to type, and how to complete complex workflows.

### Key Features

- **Privacy-First:** Local-first processing with optional cloud features
- **Visual Guidance:** Animated mascot that moves to show where to click
- **Smart Planning:** AI-generated task breakdowns with web research
- **Element Highlighting:** Precise DOM element identification and highlighting
- **Configurable:** Choose between local (Nano) or cloud (Gemini) for different operations

## Architecture

### System Overview

```
┌─────────────────────────────────────────────────┐
│           Background.js (Lifecycle)             │
│    • Extension toggle & injection               │
│    • Per-tab state tracking                     │
└──────────────┬────────────────┬─────────────────┘
               │                │
    Injects    │                │  Opens
               ▼                ▼
┌──────────────────────┐  ┌────────────────────────┐
│    Content.js        │  │      SidePanel         │
│  (Eyes & Hands)      │◄─┤       (Brain)          │
│                      │  │                        │
│ • Screenshot capture │  │ • Vue.js UI            │
│ • DOM manipulation   │  │ • AI orchestration     │
│ • Halo Mascot widget │  │ • Task planning        │
│ • Element highlight  │  │ • chrome.storage       │
└──────────────────────┘  └────────────────────────┘
```

### Component Layers

The SidePanel follows a strict 3-layer architecture:

```
Components (Vue files)
    ↓ imports
View-Logic layer (UI state & computed values)
    ↓ imports
Hooks layer (Business logic)
    ↓ imports
Services layer (API wrappers)
```

**System Prompts and Responsibilities**

| Function               | System Prompt Name            | Purpose (English)                                            | Model Used |
| ---------------------- | ----------------------------- | ------------------------------------------------------------ | ---------- |
| Screen Summary         | `screen_summary_agent`        | Summarize visual screen content and UI context               | Nano       |
| Generate Suggestions   | `suggestion_generation_agent` | Generate action suggestions based on screen + user context   | Nano       |
| Learning Web Search    | `goal_web_research_agent`     | Search the web for useful information to assist user goals   | Cloud      |
| Build To-Do            | `todo_structuring_agent`      | Convert goal + context into a structured task - to-do format | Cloud      |
| UI Element Grid Vision | `ui_element_locator`          | Find the correct UI element in the interface with a 8×8 grid | Nano       |
| Local DOM Analysis     | `dom_analysis_local`          | Analyze sanitized DOM locally to identify elements           | Nano       |
| Cloud DOM Analysis     | `dom_analysis_cloud`          | Analyze DOM via Cloud instead of Nano if activated           | Cloud      |
| Congratulation Message | `completion_response_agent`   | Generate final confirmation message                          | Nano       |

_Notes: if Nano is disabled an user select Cloud only all Nano 'Model Used' will be used with the Cloud API_

## Agent Communication Flow

```mermaid
sequenceDiagram
    participant User
    participant HaloCore as Halo Core - Extension
    participant Nano as Nano
    participant Cloud as Cloud
    participant Vision as VisionTool
    participant DOMTool as DOMTool
        participant Mascot as Halo Mascot - Floating Assistant

    HaloCore->>Nano: Provide URL and current language
    Vision->>Nano: Capture + summarize screen
    Nano-->>HaloCore: Generate Suggestions

    User->>HaloCore: Select or enters goal

    HaloCore->>Cloud: Send goal + summary
    Cloud-->>HaloCore: Learn with Web Search
    HaloCore->>Cloud: Send learning
    Cloud-->>HaloCore: Structured To-Do list
    HaloCore-->>User: Display To-Do list

    Vision ->> HaloCore: Capture Screen and divide it as 8x8 grid
    DOMTool->> HaloCore: Sanitize and filter nodes in DOM


    loop For each task in the To-Do
        HaloCore->>Nano: Locate UI element on 8×8 grid
        Nano-->>HaloCore: Returns grid cell position
        User ->> HaloCore: Hover a task in the To-Do

        HaloCore->>Mascot: Move to grid cell (spring animation)

        alt useCloudForDomAnalysis = false
            HaloCore->>Nano: Analyze sanitized DOM
            Nano-->>HaloCore: DOM element match
        else useCloudForDomAnalysis = true
            HaloCore->>Cloud: Analyze sanitized DOM
            Cloud-->>HaloCore: DOM element match
        end

        User->>HaloCore: Click a task in the To-Do
        HaloCore->>DOMTool: Highlight DOM element with CSS shadow
    end

    User ->> User: Do tasks step-by-step

    User->>HaloCore: Marks final task as completed
    HaloCore-->>User: "Completed" + Confettis
```

### 8×8 Grid System: Visual Element Positioning

Follow Halo uses a chess-like grid system to precisely locate UI elements on the screen:

```
┌──────────────────────────────────────────────────────────┐
│ Web Page / Application Interface                         │
│                                                          │
│  [0,0] [1,0] [2,0] [3,0] [4,0] [5,0] [6,0] [7,0]         │
│    ┌─────┬─────┬─────┬─────┬─────┬─────┬─────┬─────┐     │
│    │     │     │     │     │     │     │     │     │     │
│  0 │  A  │  B  │  C  │  D  │  E  │  F  │  G  │  H  │     │
│    │     │     │     │     │     │  ★  │     │     │     │ <=> Nano AI returns:
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤─────┤     │ { "x": 5, "y": 0 }
│    │     │     │     │     │     │     │     │     │     │
│  1 │     │     │     │     │     │     │     │     │     │
│    │     │     │     │     │     │     │     │     │     │
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │
│    │     │     │     │     │     │     │     │     │     │
│  2 │     │     │     │  #  │     │     │     │     │     │ <=> Button located
│    │     │     │     │     │     │     │     │     │     │ at cell [3, 2]
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │
│    │     │     │     │     │     │     │     │     │     │
│  3 │     │     │     │     │     │     │     │     │     │
│    │     │     │     │     │     │     │     │     │     │
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │
│    │     │     │     │     │     │     │     │     │     │
│  4 │     │     │     │     │     │     │     │     │     │
│    │     │     │     │     │     │     │     │     │     │
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │
│    │     │     │     │     │     │     │     │     │     │
│  5 │     │  +  │ ->  │ ->  │ ->  │     │     │     │     │ <=> Mascot animates
│    │     │     │     │     │     │     │     │     │     │ from [1,5] to [3,2]
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │    using spring physics
│    │     │     │     │     │     │     │     │     │     │
│  6 │     │     │     │     │     │     │     │     │     │
│    │     │     │     │     │     │     │     │     │     │
│    ├─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤     │
│    │     │     │     │     │     │     │     │     │     │
│  7 │     │     │     │     │     │     │     │     │     │
│    │     │     │     │     │     │     │     │     │     │
│    └─────┴─────┴─────┴─────┴─────┴─────┴─────┴─────┘     │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

**How it works:**

1. **VisionTool** (content.js) captures a screenshot and overlays an 8×8 grid
2. **User hovers** over a task in the to-do list (sidepanel)
3. **Nano AI** analyzes the screenshot and returns grid coordinates: `{"x": 3, "y": 2}`
4. **Content.js** receives coordinates and moves the **Halo Mascot** to the cell center using spring physics
5. **User clicks** the task, triggering **DOM analysis** to find the exact element
6. **DOMTool** highlights the matched element with a CSS shadow effect

This dual-approach (visual grid + DOM matching) ensures precision across any web interface.

## Tech Stack

| Category      | Technology        | Version   | Purpose                       |
| ------------- | ----------------- | --------- | ----------------------------- |
| **Frontend**  | Vue.js            | 3.5.22    | Reactive UI (Composition API) |
| **Build**     | Vite              | 7.1.12    | Build tool & dev server       |
| **Animation** | Rive              | 2.32.0    | Mascot animation runtime      |
| **Local AI**  | Chrome Nano AI    | -         | Gemini Nano (on-device)       |
| **Cloud AI**  | Google Gemini API | 2.5-flash | Cloud inference & search      |
| **Icons**     | Lucide Vue Next   | -         | Icon system                   |

### Key Dependencies

```json
{
  "@google/genai": "0.28.0",
  "@rive-app/webgl2": "2.32.0",
  "vue": "3.5.22",
  "lucide-vue-next": "0.468.0"
}
```

## Installation

### Prerequisites

1. **Chrome Canary or Chrome Dev** (for Nano AI support)
2. **Node.js** (v18+) and **pnpm**
3. **Chrome flags enabled:**
   ```
   chrome://flags/#optimization-guide-on-device-model
   chrome://flags/##prompt-api-for-gemini-nano-multimodal-input
   ```
   Set both to "Enabled" and restart Chrome.

### Quick Start

```bash
# Clone the repository
git clone https://github.com/Hodisy/follow-halo.git
cd follow-halo

# Install dependencies
pnpm install

# Build for production
pnpm run build
```

### Load Extension in Chrome

1. Open `chrome://extensions`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked"
4. Select the project root directory (where `manifest.json` is located)
5. Pin the extension to your toolbar

### Configure API Keys

1. Click the Halo extension icon
2. Complete the onboarding flow
3. For cloud features, add your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

> [!NOTE]  
> You can also setup your API key once in a `.env` file by copying the `.env.template`, renamed it and adding your API Key

## Development

### Project Structure

```
halo/
├── manifest.json              # Chrome Extension config
├── background.js              # Extension lifecycle management
├── sidepanel.html            # SidePanel entry point
├── vite.config.js            # Production build config
├── vite.dev.config.js        # Development build config
├── package.json
│
├── prompts/                  # AI system prompts (markdown)
│   ├── screen_summary_agent.md
│   ├── suggestion_generation_agent.md
│   ├── goal_web_research_agent.md
│   ├── todo_structuring_agent.md
│   ├── ui_element_locator.md
│   ├── dom_analysis_local.md
│   ├── dom_analysis_cloud.md
│   └── completion_response_agent.md
│
├── src/
│   ├── content/              # Content script (injected into pages)
│   │   ├── content.js        # Main content script
│   │   ├── bubble/           # Halo Mascot widget
│   │   └── tools/            # DOM tools, screenshots, highlights
│   │
│   └── sidepanel/           # SidePanel UI (Vue.js)
│       ├── HaloDock.vue     # Root component
│       ├── sidepanel.js     # Entry point
│       ├── components/      # Vue components
│       ├── hooks/           # Business logic (pure JS)
│       │   ├── useHalo.js   # Main hook (aggregator)
│       │   └── modules/     # Module hooks
│       ├── services/        # API wrappers (stateless)
│       │   ├── GeminiService.js
│       │   ├── NanoService.js
│       │   └── StorageService.js
│       ├── view-logic/      # UI state bridges
│       ├── utils/           # Helpers & utilities
│       └── config/          # Storage keys, constants
│
├── dev/                     # Development environment
│   ├── devMode.js          # Dev configuration
│   ├── sidepanel.dev.js    # Dev entry point (mocks chrome APIs)
│   ├── index.html          # Dev HTML page
│   └── hooks/              # Dev hook wrappers
│
├── documentation/
│   ├── presentation.md     # Full project presentation
│   ├── *.png, *.gif       # Visual assets
│   └── ...
│
└── public/
    ├── halo.riv           # Rive animation file
    └── icons/             # Extension icons
```

### Code Standards

**Architecture Rules:**

1. Components import **View-Logic** only (never hooks/services directly)
2. View-Logic receives hooks as parameters and creates computed properties
3. Hooks contain business logic (pure JS, no Vue imports)
4. Services are stateless API wrappers (pure JS)

**Naming Conventions:**

- Code & comments: **English only**
- JavaScript: `camelCase`
- Vue components: `PascalCase`
- Storage keys: `kebab-case` (e.g., `"nano-enabled"`)

## Usage

### Basic Workflow

1. **Open Halo:** Click the extension icon on any webpage
2. **Get Suggestions:** Halo analyzes the page and suggests possible actions
3. **Choose Goal:** Select a suggestion or type a custom goal
4. **Follow Steps:** Halo creates a step-by-step guide
5. **Visual Guidance:** Hover over tasks to see the mascot move to the right location
6. **Highlight Elements:** Click tasks to highlight the exact button/field
7. **Complete Tasks:** Mark each step as done
8. **Celebrate:** Confetti animation on completion!

### Privacy Modes

**Local-Only Mode** (default):

- All processing on-device
- No data sent to cloud
- Perfect for sensitive/proprietary tools

**Hybrid Mode** (optional):

- Cloud used for web research and planning
- DOM data is sanitized before cloud processing
- Personal info removed (`[REDACTED]`, `[email]`, `[phone]`)

Configure in extension settings.

## Configuration

### Storage Keys

All configuration is stored in `chrome.storage.local`. Keys are centralized in [src/sidepanel/config/storageKeys.js](./src/sidepanel/config/storageKeys.js).

Example storage structure:

```javascript
{
  "nano-enabled": true,           // Nano AI enabled
  "cloud-enabled": false,         // Cloud AI enabled
  "onboarding-completed": false,  // Onboarding status
}
```

## Use Cases

**Enterprise Users**

- Learn internal tools without data leakage
- Onboard to SaaS platforms (Salesforce, Workday, SAP)
- Document and replicate team workflows

**Freelancers & Solopreneurs**

- Master client-specific tools quickly
- Handle billing, CRM, marketing platforms
- Reduce unpaid learning time

**Students & Learners**

- Explore new software (Figma, Notion, Webflow)
- Learn through guided practice
- Build industry skills faster

**Planned contribution areas:**

- Additional system prompts for specialized workflows
- Multi-language support (UI and prompts)
- Accessibility improvements

## Acknowledgments

Built with:

- [Chrome AI for Developers](https://developer.chrome.com/docs/ai) - Gemini Nano API
- [Google Gemini](https://ai.google.dev/) - Cloud AI capabilities
- [Rive](https://rive.app/) - Beautiful animation system
- [Vue.js](https://vuejs.org/) & [Vite](https://vitejs.dev/) - Amazing DX

## License

This project is licensed under the [MIT License](./LICENSE).

## Links

- **Documentation:** See [documentation/](./documentation/presentation.md) folder
- **Demo Video:** [Follow Halo - when AI jumps into your Interface](https://www.youtube.com/watch?v=IVX09InUN0w)

<div align="center">
  <img src="./documentation/follow-halo-title.gif" alt="Halo workflow" width="600" />
</div>

<div align="center">

**Follow Halo. Your AI that guides you anywhere.** 🧿

Made by [@Yafa](https://github.com/Hodisy)

</div>
