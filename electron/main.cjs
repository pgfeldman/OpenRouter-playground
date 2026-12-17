const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// In dev, resolve paths from the project root.
// When packaged, resolve paths next to the executable (or change to app.getPath('userData')).
const BASE_DIR = app.isPackaged
    ? (process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.env.APPIMAGE || app.getPath('exe')))
    : app.getAppPath();

console.log('process.cwd():', process.cwd());
console.log('BASE_DIR:', BASE_DIR);
console.log('PORTABLE_EXECUTABLE_DIR:', process.env.PORTABLE_EXECUTABLE_DIR || '(unset)');

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 850,
        title: `OpenRouter Playground v${app.getVersion()}`,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.on('page-title-updated', (event) => {
        event.preventDefault();
    });

    // Load the built Vite output
    win.loadFile(path.join(__dirname, '../dist/index.html'));
}

function getSettingsPath() {
    return path.join(app.getPath('userData'), 'settings.json');
}

function readSettings() {
    const settingsPath = getSettingsPath();
    if (!fs.existsSync(settingsPath)) return {};
    try {
        return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    } catch {
        return {};
    }
}

// --- Filesystem IPC Handlers ---
ipcMain.handle('get-env-api-key', () => {
    const key = process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY || '';
    return key.trim();
});

ipcMain.handle('fs:read', async (_event, filePath) => {
    const targetPath = path.resolve(BASE_DIR, filePath);
    if (!fs.existsSync(targetPath)) {
        throw new Error(`File not found: ${targetPath}`);
    }
    return fs.readFileSync(targetPath, 'utf-8');
});

ipcMain.handle('fs:write', async (_event, filePath, content) => {
    const targetPath = path.resolve(BASE_DIR, filePath);
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(targetPath, content, 'utf-8');
});

ipcMain.handle('fs:list', async (_event, dirPath = '.') => {
    const targetPath = path.resolve(BASE_DIR, dirPath);
    if (!fs.existsSync(targetPath)) {
        throw new Error(`Directory not found: ${targetPath}`);
    }
    const entries = fs.readdirSync(targetPath, { withFileTypes: true }).map(entry => ({
        name: entry.name,
        isDirectory: entry.isDirectory()
    }));
    return { cwd: BASE_DIR, targetPath, entries };
});

ipcMain.handle('fs:getHomeDir', () => {
    return app.getPath('home');
});

ipcMain.handle('fs:selectDir', async (_event, defaultPath) => {
    const result = await dialog.showOpenDialog({
        defaultPath: defaultPath || app.getPath('home'),
        properties: ['openDirectory']
    });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }
    return result.filePaths[0];
});

ipcMain.handle('settings:get', (_event, key) => {
    const settings = readSettings();
    return settings[key] ?? null;
});

ipcMain.handle('settings:set', (_event, key, value) => {
    const settings = readSettings();
    settings[key] = value;
    const settingsPath = getSettingsPath();
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});