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