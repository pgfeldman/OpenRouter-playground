const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronFs', {
    readFile: (filePath) => ipcRenderer.invoke('fs:read', filePath),
    writeFile: (filePath, content) => ipcRenderer.invoke('fs:write', filePath, content),
    listDir: (dirPath) => ipcRenderer.invoke('fs:list', dirPath)
});