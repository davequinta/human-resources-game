'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { finishSessionsBeforeQuit } = require('../quit');

const settle = () => new Promise((resolve) => setImmediate(resolve));

function setup(limit) {
    class Session {
        start() {
            return 'started';
        }
        destroy() {
            this.destroying ??= new Promise((resolve) => (this.finish = resolve));
            return this.destroying;
        }
    }
    const app = new EventEmitter();
    app.quits = 0;
    app.quit = () => app.quits++;
    finishSessionsBeforeQuit(app, Session, limit);
    const quit = () => {
        const event = { prevented: false, preventDefault: () => (event.prevented = true) };
        app.emit('will-quit', event);
        return event.prevented;
    };
    return { Session, app, quit };
}

test('quitting without a camera session is immediate', () => {
    const { app, quit } = setup();
    assert.equal(quit(), false);
    assert.equal(app.quits, 0);
});
test('quitting waits for the native teardown and then quits once', async () => {
    const { Session, app, quit } = setup();
    const session = new Session();
    assert.equal(session.start(), 'started');
    assert.equal(quit(), true);
    assert.equal(quit(), true);
    await settle();
    assert.equal(app.quits, 0);
    session.finish();
    await settle();
    assert.equal(app.quits, 1);
    assert.equal(quit(), false);
});
test('a teardown that never ends cannot keep the app open', async () => {
    const { Session, app, quit } = setup(20);
    new Session().start();
    assert.equal(quit(), true);
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(app.quits, 1);
    assert.equal(quit(), false);
});
