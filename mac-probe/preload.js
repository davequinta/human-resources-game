'use strict';
const { contextBridge, ipcRenderer } = require('electron');
require('@smartspectra/node-sdk/preload');

contextBridge.exposeInMainWorld('probe', { apiKey: () => ipcRenderer.invoke('api-key') });
