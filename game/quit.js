'use strict';
// The SDK stops and destroys a session on another thread. If Node shuts down before
// that thread reports back, macOS says the game quit unexpectedly. The SDK does not
// wait for it on quit, so this does. SDK.destroy() can be called more than once.
function finishSessionsBeforeQuit(app, SDK, limit = 10000) {
    const sessions = new Set();
    const { start } = SDK.prototype;
    SDK.prototype.start = function (...args) {
        sessions.add(this);
        return start.apply(this, args);
    };
    let waiting = false;
    app.on('will-quit', (event) => {
        if (!sessions.size) return;
        event.preventDefault();
        if (waiting) return;
        waiting = true;
        let timer;
        const tooLong = new Promise((resolve) => {
            timer = setTimeout(resolve, limit);
        });
        Promise.race([Promise.allSettled([...sessions].map((session) => session.destroy())), tooLong]).then(() => {
            clearTimeout(timer);
            sessions.clear();
            app.quit();
        });
    });
}

module.exports = { finishSessionsBeforeQuit };
