/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */


const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronFs', {
    readFile: (filePath) => ipcRenderer.invoke('fs:read', filePath),
    writeFile: (filePath, content) => ipcRenderer.invoke('fs:write', filePath, content),
    listDir: (dirPath) => ipcRenderer.invoke('fs:list', dirPath),
    getHomeDir: () => ipcRenderer.invoke('fs:getHomeDir'),
    selectDirectory: (defaultPath) => ipcRenderer.invoke('fs:selectDir', defaultPath),
    getSetting: (key) => ipcRenderer.invoke('settings:get', key),
    setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),
    getEnvApiKey: () => ipcRenderer.invoke('get-env-api-key')
});