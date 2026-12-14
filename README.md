# OpenRouter-playground
# OpenRouter Playground

A local-first desktop chat client for OpenRouter. It uses project-based YAML configurations and saves conversation logs directly to disk without requiring a separate backend server.

## Prerequisites

* Node.js (v18 or later)
* An OpenRouter API key

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add your API key:**
   Create a `.env` file in the project root with your OpenRouter key:
   ```env
   VITE_OPENROUTER_API_KEY=sk-or-v1-your-key-here
   ```

3. **Create a project folder:**
   Create a directory under `projects/` (for example, `projects/test_project1/`) and add a `config.yaml` file:
   ```yaml
   project_name: "test_project1"
   model_name: "google/gemini-3-pro-image"
   embedding_model: "openai/text-embedding-3-small"
   openrouter_api_key_file: ".env"
   logging: true
   system_prompt: |
     You are a helpful assistant.
   ```
   The `openrouter_api_key_file` field is optional and defaults to `.env` in the root directory. It supports standard `.env` syntax or a plain text file containing only the key.

## Running and Packaging

Use the included `Makefile` for common tasks:

* `make dev` - Start the Vite dev server for browser testing (`http://localhost:5173/`).
* `make electron` - Build the project and launch it as a desktop app.
* `make package` - Build a standalone executable in the `release/` directory.
* `make clean` - Remove `dist/` and `release/` build artifacts.

## Using the App

### Sidebar Controls
* **Load Project:** Select a folder from `projects/` to load its `config.yaml`, set the active model, and reset the chat with that project's system prompt.
* **Change Model:** Type in the combobox to filter available OpenRouter models and switch the active model on the fly.
* **Update Project:** Save the currently selected model back to the loaded project's `config.yaml`.
* **Logging On/Off:** Toggle whether chat turns are saved to a timestamped `log_YYYY-MM-DD_HH-MM-SS.yaml` file inside the active project folder.

### Chat Modes
* **Send:** Standard multi-turn chat using the project's system prompt and conversation history.
* **Prefill:** Uses Assistant Prefill for direct text continuation. Your first message seeds the text to continue from, and subsequent messages act as steering instructions (such as "continue the story").

### Debug Console
The bottom panel displays status messages, token counts, and API errors.

## Running the Packaged App

When running the standalone binary (such as the Linux `.AppImage` or Windows `.exe`) on another machine, place your `projects/` folder and `.env` file in the same directory as the executable.
