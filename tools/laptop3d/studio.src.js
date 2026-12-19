/* Calculates the studio light once (see README). Writes 5 bits of brightness and 8 bits per colour. */
import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, WebGLRenderer } from 'three';

/* ---------------- Light: a dark studio with soft boxes ---------------- */
function studio(renderer, size) {
    const s = new Scene();
    const add = (color, power, w, h, x, y, z) => {
        const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
        m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    s.background = new Color(0x3c3c3c);
    add('#ffffff', 9, 10, 4, 0, 10, -3);        // overhead
    add('#ffffff', 7, 2.4, 10, -11, 4, 2);      // left strip
    add('#ffffff', 6, 2, 9, 11, 5, -2);         // right strip
    add('#ffffff', 3, 14, 1.6, 0, 5, -12);      // rim from behind
    add('#ffffff', 1.6, 7, 4, -4.5, 1.5, 12);   // soft front window
    add('#ffffff', 0.42, 40, 40, 0, -9, 0.01);  // the desk below: the open lid mirrors it
    add('#ffffff', 6.5, 5, 5, 8.5, -7, 1);      // brighter patches give the lid its gradient
    add('#ffffff', 6.5, 5, 5, -8.5, -7, 1);
    add('#ffffff', 8, 5, 4, -5, -8.5, 6);
    add('#ffffff', 6, 4.5, 3, 1, -8, 6.4);      // seen in the lid when the back faces you
    add('#ffffff', 1.0, 9, 2.2, 0, -2.2, 11);
    add('#ffffff', 1.1, 5, 2.4, -7, 0.4, 10);   // low side windows, so ports and edges can be read
    add('#ffffff', 1.1, 5, 2.4, 7, 0.4, 10);
    // all around at table height, so the upright edges are never black
    for (const [x, z] of [[-12, 0], [12, 0], [0, -12.5]]) add('#ffffff', 1.6, 20, 5, x, 0.4, z);
    const pm = new PMREMGenerator(renderer);
    pm._setSize = () => { pm._cubeSize = size; };      // three.js starts at 256, which is more than this needs
    return pm.fromScene(s, 0.04, 0.1, 100, { size });
}

// Picture: one row per blur level, six cube sides next to each other; left half colour, right half brightness.
export async function bake(size) {
    const renderer = new WebGLRenderer(), target = studio(renderer, size), levels = Math.log2(size) - 2;
    const gl = renderer.getContext(), texture = renderer.properties.get(target.texture).__webglTexture;
    const half = size * 6, c = document.createElement('canvas');
    c.width = half * 2; c.height = size * 2 - 8;
    const g = c.getContext('2d'), d = g.createImageData(c.width, c.height);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    for (let level = 0, top = 0; level < levels; level++) {
        const n = size >> level, px = new Float32Array(n * n * 4);
        for (let side = 0; side < 6; side++) {
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + side, texture, level);
            gl.readPixels(0, 0, n, n, gl.RGBA, gl.FLOAT, px);
            for (let i = 0; i < n * n; i++) {
                const v = [0, 1, 2].map(k => Math.max(0, px[i * 4 + k]));
                const e = Math.max(0, Math.min(31, Math.floor(Math.log2(Math.max(...v, 1e-6))) + 16));
                const o = ((top + Math.floor(i / n)) * c.width + side * n + i % n) * 4;
                // value = 9 bit number * 2^(e - 24); the lowest bit is dropped
                v.forEach((x, k) => { d.data[o + k] = Math.min(255, Math.round(x / Math.pow(2, e - 24) / 2)); d.data[o + half * 4 + k] = e; });
            }
        }
        top += n;
    }
    if (gl.getError()) throw new Error('could not read the light');
    g.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
}
