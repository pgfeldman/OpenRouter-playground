/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */

const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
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

const helpWindows = new Map();

function openHelpWindow(pageKey, title, fileName, query = {}) {
    const existing = helpWindows.get(pageKey);
    if (existing && !existing.isDestroyed()) {
        if (existing.isMinimized()) existing.restore();
        existing.focus();
        return;
    }

    const win = new BrowserWindow({
        width: pageKey === 'about' ? 480 : pageKey === 'navigation' ? 980 : 760,
        height: pageKey === 'about' ? 420 : pageKey === 'navigation' ? 760 : 680,
        minWidth: 360,
        minHeight: 300,
        title,
        autoHideMenuBar: true,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.on('page-title-updated', (event) => {
        event.preventDefault();
    });

    const openExternalIfWeb = (url) => {
        try {
            const parsed = new URL(url);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                shell.openExternal(url);
                return true;
            }
        } catch {
            // Ignore malformed URLs
        }
        return false;
    };

    win.webContents.setWindowOpenHandler(({ url }) => {
        openExternalIfWeb(url);
        return { action: 'deny' };
    });

    win.webContents.on('will-navigate', (event, url) => {
        if (openExternalIfWeb(url)) {
            event.preventDefault();
        }
    });

    win.on('closed', () => {
        helpWindows.delete(pageKey);
    });

    const filePath = path.join(__dirname, '../dist/help', fileName);
    const loadOptions = Object.keys(query).length > 0 ? { query } : undefined;
    win.loadFile(filePath, loadOptions);

    helpWindows.set(pageKey, win);
}

function buildAppMenu() {
    const isMac = process.platform === 'darwin';

    const template = [
        ...(isMac ? [{ role: 'appMenu' }] : []),
        { role: 'fileMenu' },
        { role: 'editMenu' },
        { role: 'viewMenu' },
        { role: 'windowMenu' },
        {
            role: 'help',
            submenu: [
                {
                    label: 'How to Use',
                    click: () => openHelpWindow(
                        'how-to-use',
                        'How to Use OpenRouter Playground',
                        'how-to-use.html'
                    )
                },
                { type: 'separator' },
                {
                    label: 'Navigation',
                    click: () => openHelpWindow(
                        'navigation',
                        'Navigation - OpenRouter Playground',
                        'navigation.html'
                    )
                },
                { type: 'separator' },
                {
                    label: 'About OpenRouter Playground',
                    click: () => openHelpWindow(
                        'about',
                        `About OpenRouter Playground v${app.getVersion()}`,
                        'about.html',
                        { version: app.getVersion() }
                    )
                }
            ]
        }
    ];

    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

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

app.whenReady().then(() => {
    buildAppMenu();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});