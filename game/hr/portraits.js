// Consented short-lived camera replay is kept separate from the illustrated characters.
class Replay {
    constructor() {
        this.frames = [];
        this.last = -Infinity;
    }
    grab(video, time) {
        if (video.readyState < 2 || time - this.last < 0.075) return;
        const frame = this.frames.length < 24 ? document.createElement('canvas') : this.frames.shift();
        frame.width = 480;
        frame.height = 360;
        const c = frame.getContext('2d');
        const scale = Math.max(480 / video.videoWidth, 360 / video.videoHeight);
        const w = video.videoWidth * scale,
            h = video.videoHeight * scale;
        c.translate(480, 0);
        c.scale(-1, 1);
        c.drawImage(video, (480 - w) / 2, (360 - h) / 2, w, h);
        this.frames.push(frame);
        this.last = time;
    }
    show(canvas, progress) {
        if (!this.frames.length) return false;
        const i = Math.round(Math.min(1, Math.max(0, progress)) * (this.frames.length - 1));
        canvas.getContext('2d').drawImage(this.frames[i], 0, 0, canvas.width, canvas.height);
        return true;
    }
    clear() {
        this.frames.forEach((frame) => {
            frame.width = 0;
        });
        this.frames = [];
        this.last = -Infinity;
    }
}
module.exports = { Replay };
