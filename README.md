# OpenRouter Playground

![Application screenshot](data/screenshot.png)

A local-first desktop chat client for OpenRouter. It uses project-based YAML configurations and saves conversation logs directly to disk without requiring a separate backend server. You can have multiple chat projects, each with different default models, system prompts, and OpenRounter keys.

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
   Create a directory for your project (for example, `projects/test_project1/`) and add a `config.yaml` file:
   ```yaml
   project_name: "test_project1"
   model_name: "google/gemini-3-pro-image"
   embedding_model: "openai/text-embedding-3-small"
   openrouter_api_key_file: ".env"
   logging: true
   system_prompt: |
     You are a helpful assistant.
   ```
   The `openrouter_api_key_file` field is optional and defaults to `.env` in the application's root directory. It supports standard `.env` syntax, a plain text file containing only the key, and either relative or absolute file paths.

## Running and Packaging

Use the included `Makefile` for common tasks:

* `make dev`: Start the Vite dev server for browser testing (`http://localhost:5173/`).
* `make electron`: Build the project and launch it as a desktop app.
* `make package`: Build a standalone executable in the `release/` directory.
* `make launch`: Run the packaged Linux AppImage from `release/`.
* `make clean`: Remove `dist/` and `release/` build artifacts.

## Using the App

### Sidebar Controls
* **Set Projects Folder:** Opens a native folder picker to choose the directory containing your project folders. On first launch, this defaults to your home directory. Your selection is saved automatically for future sessions.
* **Load Project:** Select a subfolder from the active projects directory to load its `config.yaml`, set the active model, and reset the chat with that project's system prompt.
* **Change Model:** Type in the combobox to filter available OpenRouter models and switch the active model on the fly.
* **Update Project:** Save the currently selected model back to the loaded project's `config.yaml`.
* **Logging On/Off:** Toggle whether chat turns are saved to a timestamped `log_YYYY-MM-DD_HH-MM-SS.yaml` file inside the active project folder.

### Chat Modes
* **Send:** Standard multi-turn chat using the project's system prompt and conversation history.
* **Prefill:** Uses Assistant Prefill for direct text continuation. Your first message seeds the text to continue from, and subsequent messages act as steering instructions (such as "continue the story").

### Debug Console
The bottom panel displays status messages, token counts, and API errors.

## Running the Packaged App

When running the standalone binary (such as the Linux `.AppImage` or Windows `.exe`) on another machine:

1. Click **Set Projects Folder** to point the app to wherever your project folders are stored.
2. If your `config.yaml` uses the default relative `openrouter_api_key_file: ".env"`, place your `.env` file in the same directory as the executable. Alternatively, set `openrouter_api_key_file` to an absolute path pointing to your key file anywhere on disk.