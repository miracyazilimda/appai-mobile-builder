const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('appaiSecureStorage', {
  getApiKey: () => ipcRenderer.invoke('appai:api-key:get'),
  setApiKey: (apiKey) => ipcRenderer.invoke('appai:api-key:set', apiKey),
  deleteApiKey: () => ipcRenderer.invoke('appai:api-key:delete'),
});
