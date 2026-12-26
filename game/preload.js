'use strict';
const { contextBridge, ipcRenderer } = require('electron');
require('@smartspectra/node-sdk/preload');

contextBridge.exposeInMainWorld('game', {
    apiKey: () => ipcRenderer.invoke('api-key'),
    recording: (name, twoVoices) => ipcRenderer.invoke('recording', name, twoVoices),
});
