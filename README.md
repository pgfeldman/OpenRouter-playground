# OpenRouter Playground

## Download and First Launch

Prebuilt binaries for Linux, Windows, and macOS are available on the [GitHub Releases](https://github.com/pgfeldman/openrouter-playground/releases/latest) page.

Because the release builds are not signed with paid Apple or Windows developer certificates, your operating system may display a security prompt the first time you open the app:

- **Linux (`.AppImage`):** Mark the file as executable before running it by opening a terminal in your download folder and running `chmod +x "OpenRouter Playground-1.0.0.AppImage"` (or enable **Allow executing file as program** in the file's properties).
- **Windows (`.exe`):** If Windows SmartScreen displays "Windows protected your PC," click **More info** and then **Run anyway**.
- **macOS (`.dmg`):** Open the `.dmg` and drag **OpenRouter Playground** into your **Applications** folder. If macOS Gatekeeper blocks the app from opening, right-click (or Control-click) the app in **Applications** and select **Open**, or open **System Settings > Privacy & Security** and click **Open Anyway**.

![Application screenshot](data/screenshot.png)

A local-first desktop chat client for OpenRouter ([sign up here](https://openrouter.ai/sign-up)). It uses project-based YAML configurations and saves conversation logs directly to disk without requiring a separate backend server. You can maintain multiple chat projects, each with its own default model, reasoning level, system prompt, and OpenRouter key.

## Prerequisites

- Node.js (v18 or later)
- An OpenRouter API key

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

3. **Create a project:**
   You can create projects inside the app using the **New Project** button, or manually create a directory (for example, `projects/test_project1/`) with a `config.yaml` file:
   ```yaml
   project_name: "test_project1"
   model_name: "google/gemini-2.5-flash"
   embedding_model: "openai/text-embedding-3-small"
   openrouter_api_key_file: ".env"
   logging: true
   reasoning: "NONE"
   system_prompt: |
     You are a helpful assistant.
   ```
   - `openrouter_api_key_file` is optional and defaults to `.env` in the application's root directory. It supports standard `.env` syntax, a plain text file containing only the key, and either relative or absolute file paths.
   - `reasoning` is optional (defaults to `"NONE"`) and accepts `NONE`, `MINIMAL`, `LOW`, `MEDIUM`, `HIGH`, or `XHIGH`.

## Running and Packaging

Use the included `Makefile` for common tasks:

- `make dev`: Start the Vite dev server for browser testing (`http://localhost:5173/`).
- `make electron`: Build the project and launch it as a desktop app.
- `make package`: Build a standalone executable in the `release/` directory.
- `make launch`: Run the packaged Linux AppImage from `release/`.
- `make clean`: Remove `dist/` and `release/` build artifacts.

## Using the App

### Sidebar Controls
- **Set Projects Folder:** Opens a native folder picker to choose the directory containing your project folders. On first launch, this defaults to your home directory. The selected path is stored in Electron's user data directory so it persists across restarts and AppImage updates.
- **New Project:** Opens a dialog pre-filled with default settings to create a new project folder and `config.yaml` inside the active projects directory, then loads it automatically.
- **Load Project:** Select a subfolder from the active projects directory to load its `config.yaml`, apply its model, reasoning level, and logging setting, and reset the chat with that project's system prompt.
- **Change Model:** Type in the combobox to filter available OpenRouter models and switch the active model on the fly.
- **Reasoning Level:** Choose the reasoning effort level (`NONE`, `MINIMAL`, `LOW`, `MEDIUM`, `HIGH`, `XHIGH`) sent with chat requests.
- **Update Project:** Save the currently selected model and reasoning level back to the loaded project's `config.yaml`.
- **Logging On/Off:** Toggle whether chat turns are saved to a YAML file inside the active project folder.
- **Logfile Name & Set:** Enabled whenever **Logging** is checked. Displays the active timestamped filename (`log_YYYY-MM-DD_HH-MM-SS.yaml`). Edit the field and click **Set** to switch the target log file before the next interaction is recorded.
- **Continue Chat & Set:** Filter and select an existing `log*.yaml` file from the active project directory. Clicking **Set** loads the saved conversation into the chat window and history (alongside the project's system prompt) and sets **Logfile Name** to that file so new messages append to it.

### Chat Modes
- **Send:** Standard multi-turn chat using the project's system prompt and conversation history.
- **Prefill:** Uses Assistant Prefill for direct text continuation. Your first message seeds the text to continue from, and subsequent messages act as steering instructions (such as "continue the story").

### Debug Console
The bottom panel displays status messages, token counts, and API errors.

## Running the Packaged App

When running the standalone binary (such as the Linux `.AppImage` or Windows `.exe`) on another machine:

1. Click **Set Projects Folder** to point the app to wherever your project folders are stored. The app will remember this location on future launches.
2. Click **New Project** to initialize a project folder, or select an existing one from the dropdown.
3. If your `config.yaml` uses the default relative `openrouter_api_key_file: ".env"`, place your `.env` file in the same directory as the executable. Alternatively, set `openrouter_api_key_file` to an absolute path pointing to your key file anywhere on disk.