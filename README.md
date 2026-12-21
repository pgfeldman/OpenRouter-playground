# OpenRouter Playground

A local-first desktop chat client for OpenRouter ([sign up here](https://openrouter.ai/sign-up)). Unlike the OpenAI, Anthropic, Google, Meta, and X, Openrouter let's you use any of their hundreds of models, and has a [Zero Data Retention Policy](https://openrouter.ai/docs/guides/features/zdr). Don't want your data being used for... whatever? OpenRouter is arguably a better way to go. It uses project-based YAML configurations and saves conversation logs directly to disk without requiring a separate backend server. You can maintain multiple chat projects, each with its own default model, reasoning level, system prompt, and OpenRouter key.

![Application screenshot](data/screenshot.png)

# For Users

## Setup and First Launch

Prebuilt binaries for Linux, Windows, and macOS are available on the [GitHub Releases](https://github.com/pgfeldman/openrouter-playground/releases/latest) page.

Because the release builds are not signed with paid Apple or Windows developer certificates, your operating system may display a security prompt the first time you open the app:

### 1. Creat your OpenRouterPlayground Folder.

Create one dedicated folder for your projects, the app executable, and your API key file. Keep this folder outside any Git repository, and consider placing it outside cloud-synced folders such as OneDrive or iCloud if you do not want your API key synced off your machine.

### 2. Add Your Secrets File

Create a plain-text file directly inside your projects directory (for example `your_secret_api_key_file.txt`, the default used by **New Project**). Add your OpenRouter key using either supported variable name:

```text
OPENROUTER_API_KEY=sk-or-v1-your-key-here
```

```text
VITE_OPENROUTER_API_KEY=sk-or-v1-your-key-here
```

In each project's `config.yaml`, set `openrouter_api_key_file` to the filename only, with no folder path:

```yaml
openrouter_api_key_file: "your_secret_api_key_file.txt"
```

If you prefer not to store a file in the projects directory, you can set `OPENROUTER_API_KEY` or `VITE_OPENROUTER_API_KEY` as an OS environment variable instead.

### 3. Platform Instructions

#### Windows

* **Projects directory:** Create `C:\Users\<YourName>\OpenRouterProjects`. Avoid `C:\Program Files`, since the folder needs to be writable, and keep it outside OneDrive if you want the key file to stay local.
* **Place the files:** Move `OpenRouter Playground v1.0.4.exe` and your secrets file into `C:\Users\<YourName>\OpenRouterProjects`.
* **First-launch security:** Windows Defender SmartScreen typically displays a **Windows protected your PC** prompt for unsigned executables. Click **More info**, then click **Run anyway**. If the file stays blocked, right-click the `.exe`, open **Properties**, check **Unblock** (if shown on the **General** tab), and click **OK**.

#### macOS (Apple Silicon)

* **Projects directory:** Create `~/OpenRouterProjects` (for example `/Users/<YourName>/OpenRouterProjects`).
* **Place the files:** Open `OpenRouter Playground-v1.0.4-arm64.dmg` and drag `OpenRouter Playground.app` into `~/OpenRouterProjects` (or into `/Applications` if you prefer). Put your secrets file in `~/OpenRouterProjects`.
* **First-launch security:** macOS Gatekeeper typically blocks unsigned or unnotarized apps on first launch. Open the app once, dismiss the warning, then go to **System Settings > Privacy & Security**, scroll to the **Security** section, and click **Open Anyway**. (On older macOS versions, Control-clicking the app and choosing **Open** also works.) If macOS still refuses to launch it or says the app is damaged, remove the quarantine attribute in Terminal:

```bash
xattr -cr ~/OpenRouterProjects/"OpenRouter Playground.app"
```

#### Linux

* **Projects directory:** Create `~/OpenRouterProjects` (for example `/home/<YourName>/OpenRouterProjects`).
   * **Place the files:** Move `OpenRouter Playground-v1.0.4.AppImage` and your secrets file into `~/OpenRouterProjects`.
* **FUSE requirements:** You may need to install the libfuse version 2 library on your system to run Electron apps. Check your Distro for the correct packages to install. For Ubuntu (>= 24.04) & Debian (>= 13) run the following: 
```bash
sudo add-apt-repository universe
sudo apt install libfuse2t64
```
* **First-launch security:** Downloaded files usually do not have execute permission enabled. Grant it in your file manager (**Properties > Permissions > Allow executing file as program**) or from Terminal, then launch the app:

```bash
chmod +x ~/OpenRouterProjects/"OpenRouter Playground-v1.0.4.AppImage"
~/OpenRouterProjects/"OpenRouter Playground-v1.0.4.AppImage"
```

* **If the AppImage fails to start:** Some recent Ubuntu and Debian releases require `libfuse2` (or `libfuse2t64`) to run AppImages directly. You can install the matching package for your distribution, or launch with `--appimage-extract-and-run`. If Electron reports a sandbox error, add `--no-sandbox`.

### 4. Select the Projects Folder

When the app opens, click **Set Projects Folder** and choose your `OpenRouterProjects` directory. You can then select an existing project from the dropdown or click **New Project** to create one.



# For Developers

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