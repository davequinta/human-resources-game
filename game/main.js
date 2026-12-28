'use strict';
const path = require('path');
const { app, BrowserWindow, ipcMain, screen, session, systemPreferences } = require('electron');
const { bindSmartSpectraIpc, SmartSpectraSDK } = require('@smartspectra/node-sdk/main');
const { readApiKey } = require('./api-key');
const { readRecording } = require('./read-recording');
const { finishSessionsBeforeQuit } = require('./quit');

finishSessionsBeforeQuit(app, SmartSpectraSDK);

function openWindow() {
    const win = new BrowserWindow({
        // 16:9, the shape of a video call and of the demo video.
        width: Math.min(1280, screen.getPrimaryDisplay().workAreaSize.width),
        height: Math.min(720, screen.getPrimaryDisplay().workAreaSize.height),
        useContentSize: true,
        minWidth: 900,
        minHeight: 620,
        backgroundColor: '#0B1420',
        title: 'Human Resources',
        webPreferences: {
            preload: path.join(__dirname, 'dist', 'inspection-preload.js'),
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false,
            // The call keeps going if another window covers this one.
            backgroundThrottling: false,
        },
    });
    bindSmartSpectraIpc(win);
    // Keep the native event loop alive until the renderer has awaited SDK.stop().
    // beforeunload alone cannot delay process teardown for an asynchronous drain.
    let closing = false, drained = false, watchdog;
    function finishClose() {
        if (drained || win.isDestroyed()) return;
        drained = true;
        clearTimeout(watchdog);
        win.close();
    }
    function onDrained(event) {
        if (closing && event.sender === win.webContents) setImmediate(finishClose);
    }
    ipcMain.on('call-drained', onDrained);
    win.once('closed', () => {
        clearTimeout(watchdog);
        ipcMain.removeListener('call-drained', onDrained);
    });
    win.on('close', (event) => {
        if (drained || win.webContents.isCrashed() || !win.webContents.getURL()) return;
        event.preventDefault();
        if (closing) return;
        closing = true;
        watchdog = setTimeout(finishClose, 15000);
        win.webContents.send('close-call');
    });
    // Only ever shows its own page, so nothing remote inherits the camera grant.
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (event) => {
        // Reset saved game reloads the page to start clean.
        if (event.url !== win.webContents.getURL()) event.preventDefault();
    });
    win.loadFile(path.join(__dirname, 'hr.html'));
}

app.whenReady().then(async () => {
    ipcMain.handle('api-key', () => readApiKey());
    ipcMain.handle('recording', (_event, name, twoVoices) => readRecording(name, twoVoices));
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
