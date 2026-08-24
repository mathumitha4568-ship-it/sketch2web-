# ⚡ Sketch2Web – From Sketch to Web: Instant Code Generator

> **Turn hand-drawn UI sketches, wireframes, and website mockups into clean, responsive, and functional frontend websites using Google Gemini Computer Vision AI.**

---

## 📖 Overview

**Sketch2Web** is an AI developer tool designed to bridge the gap between initial ideation and working code. By analyzing hand-drawn sketches, paper wireframes, and mockup screenshots, Sketch2Web detects UI components, hierarchy, color palettes, and responsive structures, transforming them into production-ready **HTML5**, **CSS3**, and **Vanilla JavaScript** accompanied by automated architecture documentation and an interactive live preview.

---

## ✨ Features

- 🖼️ **Multi-Format Image Input**: Accepts PNG, JPG, JPEG, and WEBP sketches via drag-and-drop, file browsing, or direct clipboard pasting (`Ctrl+V`).
- 🤖 **Computer Vision AI Analysis**: Employs Google Gemini Vision models (`gemini-2.5-flash` / `gemini-3.7-flash`) to detect:
  - Navigation bars, logos, and call-to-action buttons
  - Hero sections, headings, and value propositions
  - Cards, feature grids, pricing tables, and testimonials
  - Forms, search bars, and text input fields with validation
  - Media placeholders, avatars, and footer links
- 💻 **Semantic HTML5 & Modern CSS3**: Generates accessible semantic markup and responsive CSS with custom properties, Flexbox/Grid, and media queries for desktop, tablet, and mobile.
- ⚡ **Functional JavaScript**: Injects real interaction logic (form validation, mobile hamburger navigation, modal triggers, and button states).
- 👁️ **Sandboxed Live Interactive Preview**: Embedded `<iframe>` with a responsive device viewport switcher (`Desktop 100%`, `Tablet 768px`, `Mobile 375px`, `Reload`, and `Pop-out New Tab`).
- 📑 **Tabbed Studio Workspace**: Switch seamlessly between **Live Preview**, **HTML**, **CSS**, **JavaScript**, and **Documentation**.
- 📋 **Copy & Download Utilities**: One-click copying with visual feedback and individual/bundled downloads (`index.html`, `style.css`, `script.js`, `DOCUMENTATION.md`).
- 🎨 **Built-in Sample Sketches**: 4 instant preset wireframes (SaaS Landing Page, E-Commerce Product, Auth Modal, Analytics Dashboard) to test immediately without drawing.
- 🔒 **Security-First Architecture**: API keys are isolated on the Express backend; sandboxed iframes prevent client-side execution leakage.

---

## 🏗️ Architecture

```mermaid
graph TD
    User([User Sketch / Wireframe / Screenshot]) -->|Upload / Drag & Drop / Paste / Sample| Frontend[Vanilla JS Frontend Studio]
    Frontend -->|POST /generate Base64 Image| Backend[Express.js Backend: server.js]
    Backend -->|Secure Server-Side Auth| Gemini[Google Gemini 2.5 / 3.7 Vision API]
    Gemini -->|Analyzes Layout, Hierarchy & Components| Gemini
    Gemini -->|Structured JSON Code & Docs| Backend
    Backend -->|JSON Response| Frontend
    Frontend -->|Injects into Isolated IFrame| Preview[Live Sandboxed Preview]
    Frontend -->|Populates Code Editors| CodeTabs[HTML / CSS / JS Editors]
    Frontend -->|Renders Markdown| Docs[Automated Architecture Specs]
```

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (Modern Flexbox/Grid, CSS Variables), Vanilla JavaScript (ES6+).
- **Backend**: Node.js, Express.js, CORS, Dotenv.
- **AI Engine**: `@google/genai` (Google Gemini Vision `gemini-2.5-flash` / `gemini-3.7-flash`).

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18+ recommended)
- A Google Gemini API Key (Get a key at [Google AI Studio](https://aistudio.google.com/app/apikey))

### 1. Installation

Navigate into the project directory:

```bash
cd sketch2web
npm install
```

### 2. Configure Environment Variables

Create or edit the `.env` file in the root directory:

```env
PORT=3000
GEMINI_API_KEY=AIzaSyYourActualGeminiApiKeyHere
```

> **Note**: Never expose your `GEMINI_API_KEY` in frontend JavaScript. The Express server safely handles all communication with Google Gemini.

### 3. Start the Application

Run the server:

```bash
node server.js
```

Or run in development watch mode:

```bash
npm run dev
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

## 🔄 How the AI Workflow Works

```
1. Image Upload
   └── User uploads sketch, drops file, pastes screenshot, or picks sample.

2. Preprocessing & Base64 Encoding
   └── Client normalizes image, validates dimensions & file size (<20MB).

3. Backend Vision API Request
   └── Express receives payload on POST /generate and forwards to Gemini Vision with structured prompts.

4. Component Detection & Reasoning
   └── Vision AI detects UI layout, typography hierarchy, forms, cards, navigation, and breakpoints.

5. Code Generation & Validation
   └── Gemini returns structured JSON containing semantic HTML, responsive CSS, interactive JS, and Markdown documentation.

6. Sandboxed Rendering & Interactive Studio
   └── Frontend populates code viewers and loads the bundle inside an isolated sandboxed iframe with responsive viewport testing.
```

---

## 📂 Project Directory Structure

```
sketch2web/
├── server.js               # Express backend & Gemini API integration
├── package.json            # Node dependencies and project scripts
├── .env                    # Environment variables (GEMINI_API_KEY)
├── .env.example            # Environment template
├── README.md               # Complete documentation
└── public/
    ├── index.html          # Main application studio UI
    ├── style.css           # Modern dark developer tool styling & responsive rules
    └── script.js           # Client-side controller, file reader, previewer, & exporter
```

---

## 🛡️ Security & Isolation

- **Server-Side API Key Protection**: The Gemini API key remains strictly on the Node.js server.
- **IFrame Sandbox Isolation**: Generated user code runs in a sandboxed `<iframe>` (`sandbox="allow-scripts allow-modals allow-forms"`), isolating execution from the main application window.
- **Input Validation**: Limits file size to 20MB and sanitizes MIME types.

---

## 🔮 Future Roadmap

- [ ] Figma / SVG direct export integration.
- [ ] Tailwind CSS and React component export options.
- [ ] Multi-page wireframe flow generation.
- [ ] Real-time canvas drawing tool inside the web UI.

---

## 📄 License

MIT License © 2026 Sketch2Web
