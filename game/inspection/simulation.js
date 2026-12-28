'use strict';

// A synthetic 2D face goes through exactly the same geometric checks as camera input.
function landmarks(gesture) {
    const points = Array(478);
    const angle = gesture === 'tilt' ? 0.36 : 0;
    function set(i,x,y) {
        points[i] = { x: x*Math.cos(angle)-y*Math.sin(angle), y: x*Math.sin(angle)+y*Math.cos(angle) };
    }
    const lid = gesture === 'close' ? 0.025 : 0.085;
    for (const [outer,inner,top,bottom,side] of [[33,133,159,145,-1],[263,362,386,374,1]]) {
        set(outer,side*0.5,0);
        set(inner,side*0.22,0);
        set(top,side*0.36,-lid/2);
        set(bottom,side*0.36,lid/2);
    }
    const gap = gesture === 'open' ? 0.22 : 0.012;
    const smile = gesture === 'smile';
    set(13,0,0.6-gap/2);
    set(14,0,0.6+gap/2);
    set(61,smile ? -0.365 : -0.275,smile ? 0.5 : 0.59);
    set(291,smile ? 0.365 : 0.275,smile ? 0.5 : 0.59);
    return points;
}

module.exports = { landmarks };
