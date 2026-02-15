const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
    getHardwareStatus: () => ipcRenderer.invoke('hardware-status'),
    onHardwareEvent: (callback) => ipcRenderer.on('hardware-event', callback),
});
