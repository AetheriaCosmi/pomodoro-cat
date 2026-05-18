const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  minimize: () => ipcRenderer.send('window:minimize'),
  close: () => ipcRenderer.send('window:close'),
  togglePin: (pinned) => ipcRenderer.send('window:toggle-pin', pinned),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
});
