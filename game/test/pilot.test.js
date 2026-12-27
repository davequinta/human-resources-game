'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

test('the four floating eyes draw close under the shield and return to their orbits', async () => {
    const { Pilot } = await import('../pilot.js');
    const { Group, Vector3 } = await import('three');
    const root = new Group();
    const eyes = Array.from({ length: 4 }, () => ({ holder: new Group(), place: { radius: 0.25 } }));
    const pilot = new Pilot(root, eyes);
    const sockets = pilot.satellites.map(s => s.socket);
    assert.deepEqual(new Set(eyes.map(eye => eye.holder.parent)), new Set(sockets));
    function positions(shield) {
        pilot.update({ power: 1, extraEyes: [1, 1, 1, 1], blush: 0, joy: 0, talk: 0, fear: 0, wobble: 0, duck: 0, shield }, 1, true);
        return eyes.map(({ holder }) => holder.getWorldPosition(new Vector3()));
    }
    const open = positions(0);
    const folded = positions(1);
    open.forEach(({ x }, i) => {
        assert.ok(Math.abs(x) > 1);
        assert.ok(Math.abs(folded[i].x) < Math.abs(x));
    });
    assert.deepEqual(positions(0), open);
});
