'use strict';
const path = require('path');
const { app, BrowserWindow, ipcMain, session, systemPreferences } = require('electron');
const { bindSmartSpectraIpc } = require('@smartspectra/node-sdk/main');
const { readApiKey } = require('./api-key');

function openWindow() {
    const win = new BrowserWindow({
        width: 1180,
        height: 800,
        backgroundColor: '#111318',
        webPreferences: {
            preload: path.join(__dirname, 'dist', 'preload.js'),
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false,
        },
    });
    bindSmartSpectraIpc(win);
    // Only ever shows its own page, so nothing remote inherits the camera grant.
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (event) => event.preventDefault());
    win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(async () => {
    // Camera names are hidden until macOS grants access. This only asks, it does not turn the camera on.
    if (process.platform === 'darwin') await systemPreferences.askForMediaAccess('camera');
    ipcMain.handle('api-key', () => readApiKey());
    session.defaultSession.setPermissionRequestHandler(async (contents, permission, respond, details) => {
        const isOwnPage = (details.requestingUrl || contents.getURL()).startsWith('file://');
        if (isOwnPage && permission === 'clipboard-sanitized-write') return respond(true);
        // Camera only: a request that also asks for the microphone is denied.
        const types = details.mediaTypes || [];
        const isCameraOnly = permission === 'media' && types.length === 1 && types[0] === 'video';
        if (!isOwnPage || !isCameraOnly) return respond(false);
        respond(process.platform !== 'darwin' || await systemPreferences.askForMediaAccess('camera'));
    });
    openWindow();
});

app.on('window-all-closed', () => app.quit());
