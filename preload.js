'use strict';
// The one doorway between a game window and the desktop app: saved progress, and which music files exist.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desk', {
  load: () => ipcRenderer.invoke('save:load'),
  store: (data) => ipcRenderer.invoke('save:store', data),
  music: () => ipcRenderer.invoke('music:list'),
});
