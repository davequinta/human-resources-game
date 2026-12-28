'use strict';
const { contextBridge, ipcRenderer } = require('electron');
require('@smartspectra/node-sdk/preload');

contextBridge.exposeInMainWorld('game', {
    onCloseCall: (drain) => {
        ipcRenderer.once('close-call', async () => {
            try {
                await drain();
            } finally {
                ipcRenderer.send('call-drained');
            }
        });
    },
    apiKey: () => ipcRenderer.invoke('api-key'),
    recording: (name, twoVoices) => ipcRenderer.invoke('recording', name, twoVoices),
});
