// The background stays out of focus. Rasterize it once per workspace.
export function office(robin) {
    const layer = document.createElement('canvas');
    layer.width = 720;
    layer.height = 540;
    const c = layer.getContext('2d');
    c.scale(1.5, 1.5);
    const rect = (color, x, y, w, h) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
    };
    const gradient = (x, y, X, Y, ...colors) => {
        const g = c.createLinearGradient(x, y, X, Y);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        return g;
    };
    rect(
        gradient(
            0,
            0,
            480,
            200,
            ...(robin ? ['#e8d3af', '#af9a83', '#806858'] : ['#cedfe2', '#6d91a1', '#305678']),
        ),
        0,
        0,
        480,
        360,
    );
    const dark = robin ? '#685049' : '#294259';
    rect('#14263840', 0, 0, 151, 257);
    rect(dark, -5, -5, 147, 250);
    rect(gradient(0, 0, 0, 246, '#86b7d3', '#fbebcd', '#ffeac1'), 0, 0, 131, 234);
    for (let i = 0; i < 8; i++) {
        const y = 108 + 67 * Math.cos(i * 3);
        rect('#8292a7', i * 25 - 23, y, 28, 210);
        for (let j = 0; j < 8; j++) rect('#e2d9ba', i * 25 - 14, y + 10 + j * 16, 9, 5);
    }
    for (let i = 0; i < 15; i++) {
        rect('#4945504d', -4, 5 + i * 16, 138, 6);
        rect(robin ? '#fff0d5c4' : '#deedf3a1', -4, i * 16, 138, 6);
    }
    rect('#514953', 94, 0, 3, 240);
    for (let i = 0; i < 11; i++) rect('#ffffed13', 126, 56 + i * 22, 350, 9);
    rect('#18284444', 345, 39, 115, 140);
    rect(dark, 341, 34, 114, 139);
    rect('#f9ebd0', 348, 41, 100, 125);
    rect(robin ? '#5e907f' : '#8bbbc8', 354, 47, 88, 89);
    c.fillStyle = '#ffc36d';
    c.beginPath();
    c.arc(399, 85, 24, 0, 7);
    c.fill();
    for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#496e7c', '#284960', '#24364e'][i];
        c.beginPath();
        c.moveTo(354, 136);
        for (let x = 0; x <= 88; x++) c.lineTo(354 + x, 101 + i * 11 + 9 * Math.cos(x / 20 + i * 3));
        c.lineTo(442, 136);
        c.fill();
    }
    c.font = 'bold 10px Menlo';
    c.fillStyle = dark;
    c.textAlign = 'center';
    c.fillText(robin ? 'SCRANTON' : 'APOLLO 11', 398, 154);
    rect(gradient(0, 235, 0, 360, dark, '#19263b'), 0, 236, 480, 135);
    for (let i = 0; i < 8; i++) {
        const y = 192 + Math.sin(i * 4) * 17;
        rect(['#dd905d', '#dda845', '#e6dac4', '#3e4459'][i % 4], 346 + i * 17, y, 16, 236 - y);
        rect('#faf1c3', 350 + i * 17, y + 7, 8, 4);
    }
    for (let i = 0; i < 16; i++) {
        const a = i * 1.5;
        c.beginPath();
        c.fillStyle = ['#456b49', '#2f5145', '#77954c'][i % 3];
        c.ellipse(54 + 28 * Math.cos(a), 165 + 19 * Math.sin(a), 11, 42, Math.cos(a) * 1.15, 0, 7);
        c.fill();
    }
    rect('#b46042', 22, 193, 60, 43);
    rect('#dd905d', 15, 188, 74, 12);
    rect('#2a1d23', 0, 235, 480, 9);
    if (robin) {
        // Filing cabinets and a desk calendar in the recruiter's cubicle.
        rect('#53635e', 0, 194, 117, 166);
        for (let i = 0; i < 3; i++) {
            rect('#92a09c', 2, 198 + 56 * i, 110, 52);
            rect('#384745', 27, 213 + 56 * i, 43, 16);
            rect('#eae1c9', 32, 216 + 56 * i, 33, 8);
        }
        rect('#ecd5a2', 20, 119, 73, 75);
        rect('#ab4131', 20, 119, 73, 20);
        c.font = 'bold 41px Helvetica';
        c.fillStyle = dark;
        c.fillText('27', 56, 180);
        rect('#523e34', 361, 185, 119, 170);
        for (let i = 0; i < 6; i++) {
            rect(i % 3 === 0 ? '#973c2d' : '#ded3b5', 370 + i * 19, 195, 17, 77);
            rect('#292528', 375 + i * 19, 242, 7, 8);
        }
    }
    const output = document.createElement('canvas');
    output.width = layer.width;
    output.height = layer.height;
    const dst = output.getContext('2d');
    dst.filter = 'blur(4px)';
    dst.drawImage(layer, -8, -8, 736, 556);
    dst.filter = 'none';
    const vignette = dst.createRadialGradient(340, 220, 80, 360, 265, 456);
    vignette.addColorStop(0, '#1515310a');
    vignette.addColorStop(1, '#0c152987');
    dst.fillStyle = vignette;
    dst.fillRect(0, 0, 720, 540);
    return output;
}
