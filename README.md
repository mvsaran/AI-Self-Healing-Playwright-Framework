# AI Self-Healing Playwright Framework

A production-grade automation framework that uses OpenAI GPT-4o to automatically detect, heal, and retry broken locators in real-time.

## 🚀 Features

- **Autonomous Healing**: Automatically detects failed locators and suggests fixes using AI.
- **Context-Aware**: Analyzes DOM structure, accessibility tree, and page state.
- **Enterprise Architecture**: Built with TypeScript, Proxy patterns, and SQLite.
- **Healing Memory**: Stores historical healing events to improve future suggestions.
- **Dynamic Reporting**: Custom HTML reports showcasing AI reasoning and healed locators.
- **Best Practices**: AI prioritizes Playwright semantic locators (`getByRole`, `getByLabel`).

## 🛠️ Tech Stack

- **Core**: Node.js, TypeScript, Playwright
- **AI**: OpenAI API (GPT-4o)
- **Storage**: SQLite3
- **Logging**: Winston
- **Reporting**: Custom HTML Reporter

## 📁 Project Structure

```
/src
  /ai         - OpenAI service & prompt templates
  /core       - Base configurations
  /healing    - Healing engine logic
  /playwright - Custom fixtures & Proxy logic
  /reporting  - HTML report generation
  /storage    - SQLite database management
  /utils      - Logging & helper functions
/tests        - Playwright test suites
/reports      - Test & Healing reports
/screenshots  - Failure captures
/logs         - Execution logs
```

## ⚙️ Setup

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Variables**:
   Create a `.env` file from `.env.example`:
   ```bash
   OPENAI_API_KEY=your_key_here
   ```
4. **Install Playwright Browsers**:
   ```bash
   npx playwright install chromium
   ```

## 🏃 Execution

- **Run all tests**:
  ```bash
  npm run test
  ```
- **View Healing Report**:
  ```bash
  npm run report
  ```

## 🔄 Healing Workflow

```mermaid
graph TD
    A[Test Action Fails] --> B[Capture DOM Snapshot]
    B --> C[Extract Accessibility Tree]
    C --> D[Send Prompt to OpenAI]
    D --> E{AI Suggests Locator?}
    E -- Yes --> F[Update History DB]
    F --> G[Retry Action with New Locator]
    G --> H{Retry Success?}
    H -- Yes --> I[Mark Test Recovered]
    H -- No --> J[Throw Original Error]
    E -- No --> J
```

## 🧠 How it Works

1. **Failure Detection**: When a locator action (e.g., `click()`) fails, the framework catches the error via a JavaScript Proxy.
2. **Context Extraction**: It captures a DOM snapshot, accessibility tree, and current URL.
3. **AI Consultation**: The framework sends a structured prompt to OpenAI with the failed locator and DOM context.
4. **Action Retry**: AI suggests a new locator (preferring semantic ones). The framework retries the action immediately.
5. **Memory & Persistence**: The event is recorded in SQLite for historical analysis and reporting.

---
*Created with ❤️ by Antigravity AI*
