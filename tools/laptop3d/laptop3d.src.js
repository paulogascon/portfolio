/* ==========================================================================
   Laptop 3D: the notebook that shows the sample client sites.
   The body is modelled in Blender (tools/laptop3d/notebook.blend.py) from the
   published size of a 16-inch notebook: 35.4 x 26.9 cm, 1.79 cm thick at the
   front and 2.57 cm at the back. Units are centimetres.

   Build: see tools/laptop3d/README.md. Output: js/laptop3d.js
   Nothing is drawn unless something moved, and all movement follows elapsed
   time, so it runs at the screen's own refresh rate (60 to 240 Hz).
   ========================================================================== */
import {
    NeutralToneMapping, BufferAttribute, CanvasTexture, Color, CubeReflectionMapping, CubeTexture, DataTexture, Group, LinearFilter,
    LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, PerspectiveCamera,
    PlaneGeometry, PointLight, RepeatWrapping, RGBFormat, Scene, ShaderMaterial, SRGBColorSpace, Texture, UnsignedInt5999Type,
    Vector2, Vector3, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/* ---------------- Measurements (cm), same as the Blender file ---------------- */
const W = 35.4, D = 26.9, T_REAR = 1.72, LID_T = 0.58;
const AXIS_Z = 2.3, AXIS_Y = 0.28;   // hinge axis: from the back edge / above the deck
const LID_Z0 = 0.5, LID_Z1 = D - AXIS_Z;
const SCR_W = 34.46, SCR_H = 21.54, SCR_Z0 = LID_Z0 + 1.82;
const LID_Y0 = 0.05 - AXIS_Y, LID_Y1 = LID_Y0 + LID_T;   // screen side / outside
const OPEN = 1.92;                   // about 110 degrees

function mapUV(g, fn, name = 'uv') {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) uv.set(fn(p.getX(i), p.getZ(i), p.getY(i)), i * 2);
    g.setAttribute(name, new BufferAttribute(uv, 2));
    return g;
}

/* ---------------- Keyboard ---------------- */
const U = 1.74, KX = -W / 2 + 1.06;
const ROWS = { hot: 4.55, fn: 6.12, num: 7.72, q: 9.46, a: 11.2, z: 12.94, sp: 14.68 };
const HOT = { hot: 1 };
function keyLayout() {
    const keys = [];
    const add = (row, x, w, label, o = {}) => keys.push({
        x0: x + 0.1, x1: x + w - 0.1,
        z0: ROWS[row] - (o.h || 0.77), z1: (o.to ? ROWS[o.to] : ROWS[row]) + (o.h || 0.77),
        label, hot: o.hot, small: o.small
    });
    const line = (row, x, list, o) => list.forEach(k => {
        const [label, w = 1, extra] = [].concat(k);
        if (label !== null) add(row, x, w * U, label, { ...o, ...extra });
        x += w * U;
    });
    const gap = w => [null, w];
    line('hot', KX + 2 * U, ['−', '+', 'mic', 'fan'], { h: 0.43, small: 1 });
    line('fn', KX, ['esc', gap(0.55), 'F1', 'F2', 'F3', 'F4', gap(0.36), 'F5', 'F6', 'F7', 'F8', gap(0.36), 'F9', 'F10', 'F11', 'F12', ['ins', 0.73]], { h: 0.5, small: 1 });
    line('num', KX, ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ['back', 2]]);
    line('q', KX, [['tab', 1.5], 'Q', ['W', 1, HOT], 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', ['\\', 1.5]]);
    line('a', KX, [['caps', 1.75], ['A', 1, HOT], ['S', 1, HOT], ['D', 1, HOT], 'F', 'G', 'H', 'J', 'K', 'L', ';', '\'', ['enter', 2.25]]);
    line('z', KX, [['shift', 2.25], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['shift', 1.75], '↑']);
    line('sp', KX, [['ctrl', 1.25], 'fn', 'win', 'alt', ['', 5.2], 'alt', 'prt', 'ai', gap(0.55), '←', '↓']);
    const NX = KX + 15 * U + 0.42, P = (W / 2 - 1.1 - NX) / 4;
    const pad = (row, list, o) => list.forEach((l, i) => add(row, NX + i * P, P, l, o));
    pad('fn', ['del', 'pse', 'home', 'end'], { h: 0.5, small: 1 });
    pad('num', ['num', '/', '*', '-']);
    pad('q', ['7', '8', '9']); pad('a', ['4', '5', '6']); pad('z', ['1', '2', '3']); pad('sp', ['→', '0', '.']);
    add('q', NX + 3 * P, P, '+', { to: 'a' });
    add('z', NX + 3 * P, P, 'enter', { to: 'sp' });
    return keys;
}

const AREA = { x0: -W / 2 + 0.7, x1: W / 2 - 0.7, z0: 3.7, z1: 15.75 };
const keyUV = (x, z) => [(x - AREA.x0) / (AREA.x1 - AREA.x0), 1 - (z - AREA.z0) / (AREA.z1 - AREA.z0)];

function canvas2d(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    return [c, c.getContext('2d')];
}
// Draws blurred boxes: the box itself is off the canvas, only its shadow lands on it.
function softBrush(g, blur, color) {
    const m = g.getTransform(), off = 1e4;
    g.shadowBlur = blur; g.shadowColor = color; g.shadowOffsetX = off; g.fillStyle = '#000';
    return (x, y, w, h) => g.fillRect(x - off / m.a, y, w, h);
}
function keyboardArt(keys, width) {
    const k = width / (AREA.x1 - AREA.x0), h = Math.round((AREA.z1 - AREA.z0) * k);
    const px = x => (x - AREA.x0) * k, pz = z => (z - AREA.z0) * k;

    // legends, drawn in white; the colour wave gives them their colour
    const [caps, g] = canvas2d(width, h);
    g.fillStyle = '#000'; g.fillRect(0, 0, width, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    keys.forEach(key => {
        const cx = px((key.x0 + key.x1) / 2), cz = pz((key.z0 + key.z1) / 2);
        if (key.hot) {
            g.fillStyle = '#b8b8b8';
            g.fillRect(px(key.x0), pz(key.z0), (key.x1 - key.x0) * k, (key.z1 - key.z0) * k);
        }
        g.fillStyle = g.strokeStyle = '#fff';
        g.lineWidth = 0.055 * k;
        if (key.label === 'win') {
            [[-0.21, -0.21], [0.02, -0.21], [-0.21, 0.02], [0.02, 0.02]].forEach(p => g.fillRect(cx + p[0] * k, cz + p[1] * k, 0.19 * k, 0.19 * k));
            return;
        }
        if (key.label === 'ai') {
            g.beginPath(); g.arc(cx, cz, 0.2 * k, 0, 7); g.stroke();
            g.beginPath(); g.arc(cx, cz, 0.07 * k, 0, 7); g.fill();
            return;
        }
        const single = key.label.length === 1;
        g.font = `600 ${(key.small ? 0.3 : single ? 0.5 : 0.32) * k}px "Instrument Sans","Segoe UI",sans-serif`;
        g.fillText(single ? key.label : key.label.toUpperCase(), cx, cz + 0.02 * k);
    });

    // light leaking out around the keys
    const [well, w] = canvas2d(width >> 1, h >> 1);
    w.scale(0.5, 0.5);
    w.fillStyle = '#000'; w.fillRect(0, 0, width, h);
    const soft = softBrush(w, 0.2 * k, '#fff');
    keys.forEach(key => soft(px(key.x0 - 0.05), pz(key.z0 - 0.05), (key.x1 - key.x0 + 0.1) * k, (key.z1 - key.z0 + 0.1) * k));
    return { caps, well };
}
/* ---------------- Drawn surfaces ---------------- */
function shadowArt() {
    const [c, g] = canvas2d(512, 420);
    softBrush(g, 96, 'rgba(0,0,0,.95)')(104, 100, 304, 220);
    return c;
}
function grainArt() {             // very fine grain, so the surface does not look like glass
    const [c, g] = canvas2d(128, 128);
    const d = g.createImageData(128, 128);
    for (let i = 0, s = 7; i < d.data.length; i += 4) {
        s = (s * 48271) % 2147483647;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = 238 + 17 * (s / 2147483647); d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c;
}

/* ---------------- Light ----------------
   The studio with its soft boxes is calculated once by studio.src.js and kept in a small picture: one row
   per blur level, six cube sides next to each other; left half colour, right half brightness.
   Calculating it in the browser takes more than half a second. */
async function studio(url) {
    const bmp = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' });
    const half = bmp.width / 2, size = half / 6, g = canvas2d(half * 2, bmp.height)[1], levels = [];
    g.drawImage(bmp, 0, 0);
    const d = new Uint32Array(g.getImageData(0, 0, half * 2, bmp.height).data.buffer);
    for (let n = size, top = 0; n >= 8; top += n, n /= 2) {
        const sides = [];
        for (let side = 0; side < 6; side++) {
            const out = new Uint32Array(n * n);
            for (let i = 0; i < n * n; i++) {
                const at = (top + Math.floor(i / n)) * half * 2 + side * n + i % n, c = d[at];
                out[i] = ((c & 255) << 1 | (c >> 8 & 255) << 10 | (c >> 16 & 255) << 19 | (d[at + half] & 31) << 27) >>> 0;
            }
            sides.push(new DataTexture(out, n, n, RGBFormat, UnsignedInt5999Type));
        }
        levels.push(sides);
    }
    const t = new CubeTexture(levels[0], CubeReflectionMapping, undefined, undefined, LinearFilter, LinearMipmapLinearFilter, RGBFormat, UnsignedInt5999Type);
    t.mipmaps = levels.slice(1).map(image => ({ image }));
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
}
// Sends it to the graphics chip, then marks it as finished light, the way three.js marks its own.
function useLight(renderer, t) {
    renderer.initTexture(t);
    t.mipmaps = [t.image[0].image, ...t.mipmaps.map(m => m.image[0].image)].map(({ width, height }) => ({ width, height }));
    t.isPMREMTexture = t.isRenderTargetTexture = true;
    return t;
}

const SCREEN_VERT = 'varying vec2 v;varying float f;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}';
const SCREEN_FRAG = [
    'uniform sampler2D a,b;uniform float ya,yb,ha,hb,m,on,w;varying vec2 v;varying float f;',
    'vec3 shot(sampler2D t,float y,float h,vec2 p){return texture2D(t,vec2(p.x,1.-(1.-p.y)*h-y*(1.-h))).rgb;}',
    'vec3 site(vec2 p){float x=p.x+m;return x<1.?shot(a,ya,ha,vec2(x,p.y)):shot(b,yb,hb,vec2(x-1.,p.y));}',   // the next site slides in from the right
    'void main(){',
    '  vec3 c;',
    '  if(w>.999)c=site(v);else{',                           // the window shrinks into the bar at the bottom
    '    float s=mix(.06,1.,w);vec2 q=vec2((v.x-.5)/s+.5,(v.y-.03*(1.-w))/s);',
    '    c=mix(vec3(.011,.012,.018),vec3(.30,.075,.02),pow(clamp(1.-length((v-vec2(.78,.08))*vec2(1.,.8)),0.,1.),2.2));',
    '    c+=vec3(.02,.03,.06)*smoothstep(.9,0.,length(v-vec2(.1,.95)));',
    '    float bar=1.-smoothstep(.052,.056,v.y);c=mix(c,c*.35+.012,bar);',
    '    vec2 k=vec2(fract((v.x-.40)/.04)-.5,(v.y-.027)/.04*.625);',
    '    if(v.x>.40&&v.x<.60)c=mix(c,vec3(.28,.29,.31),.6*(1.-smoothstep(.2,.24,max(abs(k.x),abs(k.y)))));',
    '    vec2 e=step(vec2(0.),q)*step(q,vec2(1.));c=mix(c,site(clamp(q,0.,1.)),e.x*e.y*smoothstep(0.,.22,w));',
    '  }',
    '  c*=on*mix(.62,1.,smoothstep(.05,.6,f));',            // a little darker from the side
    '  c+=vec3(.012,.013,.016)*(1.-on);',
    '  gl_FragColor=vec4(c,1.);',
    '}'
].join('\n');

/* RGB keyboard: five light patterns. js/laptop.js picks them at random and blends from one to the next.
   uT moves the colours, uB is the rhythm, uP holds the old pattern, the new one and the blend. */
const WAVE = [
    'uniform float uT,uB;uniform vec3 uP;uniform vec2 uC;varying vec2 vK;',
    'vec3 pattern(float k){float x=vK.x,y=vK.y,h,b=1.;',
    '  if(k<.5)h=x*.024+y*.012-uT;',                                                        // wave
    '  else if(k<1.5){float d=length(vK-uC);h=d*.045-uT;b=.64+.36*sin(d*.5-uB);}',          // ripple from one key
    '  else if(k<2.5){h=uT+x*.008;b=.66+.34*sin(uB);}',                                     // the whole board breathes
    '  else if(k<3.5){float c=floor((x+17.7)/1.74),n=fract(sin(c*12.99)*43758.5);',         // bars, like music
    '    float l=.5+.5*sin(uB*(.6+n*.7)+n*6.28);h=x*.028+uT;b=mix(.2,1.,smoothstep(-.14,.14,l*1.1-(15.7-y)/11.5));}',
    '  else{h=uT-x*.03+y*.05;b=.7+.3*sin(x*.33+uB);}',                                      // sweep
    '  vec3 c=clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return (c*c*(3.-2.*c)*.96+.04)*b;}',
    'vec3 wave(){return uP.z<=0.?pattern(uP.x):mix(pattern(uP.x),pattern(uP.y),uP.z);}'
].join('\n');
function paint(mat, t, into, code) {
    mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, t);
        s.vertexShader = 'varying vec2 vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=position.xz;');
        s.fragmentShader = WAVE + '\n' + s.fragmentShader.replace(into, into + '\n' + code);
    };
    mat.customProgramCacheKey = () => 'paint' + code;
    return mat;
}

// The .glb stores small whole numbers; turn them back into centimetres.
function flat(g, o) {
    const p = g.attributes.position, out = new Float32Array(p.count * 3);
    for (let i = 0, k = 0; i < p.count; i++) { out[k++] = p.getX(i); out[k++] = p.getY(i); out[k++] = p.getZ(i); }
    g.setAttribute('position', new BufferAttribute(out, 3));
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
    return g;
}

/* ---------------- Public API ---------------- */
// Lets the page draw and scroll between two pieces of work.
const breathe = () => new Promise(go => requestAnimationFrame(() => setTimeout(go)));

/* opts: model (url of the .glb), ao and light (urls of the shadow and light pictures), small, alpha, capture */
export async function createLaptop(canvas, opts) {
    const loading = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(opts.model), lighting = studio(opts.light);
    loading.catch(() => {}); lighting.catch(() => {});      // reported below, where they are awaited
    const renderer = new WebGLRenderer({ canvas, antialias: true, failIfMajorPerformanceCaveat: !opts.capture, alpha: !!opts.alpha, preserveDrawingBuffer: !!opts.capture });
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const tex = (c, color = true) => {
        const t = new CanvasTexture(c);
        if (color) t.colorSpace = SRGBColorSpace;
        t.anisotropy = aniso;
        return t;
    };
    await breathe();
    const grain = tex(grainArt(), false);
    grain.wrapS = grain.wrapT = RepeatWrapping;
    const art = keyboardArt(keyLayout(), opts.small ? 1536 : 2560);
    await breathe();
    const std = (color, metalness, roughness, more) => new MeshStandardMaterial({ color, metalness, roughness, ...more });
    const micro = { roughnessMap: grain };
    const M = {
        shell: std(0x1b1c1e, 0.35, 0.56, micro),
        pad: std(0x1e1f21, 0.25, 0.58),
        lid: std(0x4a4b4e, 0.8, 0.4),
        lidEdge: std(0x4a4c51, 0.9, 0.34),
        bezel: std(0x0c0c0d, 0.1, 0.55),
        hinge: std(0x18191b, 0.6, 0.4),
        strip: std(0xdfe1e5, 1, 0.2),
        rubber: std(0x0a0a0b, 0, 0.8),
        lens: std(0x10182a, 0.7, 0.08),
        black: std(0x050506, 0, 0.9),
        cavity: std(0x060607, 0.1, 0.85),
        button: std(0x242528, 0.5, 0.38),
        port: std(0xa9adb5, 1, 0.3),
        tongue: std(0x141518, 0.2, 0.5),
        gold: std(0xd9a75a, 1, 0.3),
        fin: std(0x4b4d52, 0.85, 0.42),
        led: new MeshBasicMaterial({ color: 0xfff1e8 }),
        cover: std(0x1b1c1e, 0.35, 0.5),
        logo: std(0x121214, 0.8, 0.3),      // raised, dark metal
        logoEdge: std(0x9b9ea4, 1, 0.22),   // its diamond-cut edge
        ink: std(0x6d7076, 0.3, 0.5),
        keyTop: std(0x101012, 0.1, 0.5, { emissive: 0xffffff, emissiveMap: tex(art.caps), emissiveIntensity: 1.1 }),
        keySide: std(0x0c0c0e, 0, 0.4, { emissive: 0xffffff, emissiveIntensity: 0.85 }),
        well: new MeshBasicMaterial({ map: tex(art.well), transparent: true, blending: 2, depthWrite: false, opacity: 0.4 }),
        screen: new ShaderMaterial({
            uniforms: { a: { value: null }, b: { value: null }, ya: { value: 0 }, yb: { value: 0 }, ha: { value: 1 }, hb: { value: 1 }, m: { value: 0 }, on: { value: 0 }, w: { value: 1 } },
            vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG
        })
    };

    const time = { uT: { value: 0 }, uB: { value: 0 }, uP: { value: new Vector3(0, 0, 0) }, uC: { value: new Vector2(0, 10) } };
    // brushed lid: light at the top corner, dark towards the hinge, as in a studio photo
    paint(M.lid, time, '#include <map_fragment>', 'diffuseColor.rgb*=mix(.42,1.5,smoothstep(-4.,30.,vK.y+vK.x*.3));');
    paint(M.keySide, time, '#include <emissivemap_fragment>', 'totalEmissiveRadiance*=wave();');
    paint(M.keyTop, time, '#include <emissivemap_fragment>', 'totalEmissiveRadiance*=mix(wave(),vec3(1.),.45*smoothstep(.75,1.,totalEmissiveRadiance.g));');
    paint(M.well, time, '#include <map_fragment>', 'diffuseColor.rgb*=wave();');

    const scene = new Scene();
    scene.environment = useLight(renderer, await lighting);
    const turn = new Group(), body = new Group();   // turns around the middle of the body
    const model = (await loading).scene;
    const pivot = model.getObjectByName('lidGroup');
    const parts = [];
    model.traverse(o => { if (o.isMesh) parts.push(o); });
    let spent = performance.now();
    for (const o of parts) {
        if (performance.now() - spent > 6) { await breathe(); spent = performance.now(); }
        const name = o.material.name;
        o.geometry = flat(o.geometry, o);
        if (name === 'keyTop') mapUV(o.geometry, keyUV);
        else if (name === 'shell') mapUV(o.geometry, (x, z, y) => [x, z + y], 'uv1');
        else mapUV(o.geometry, (x, z, y) => [x, z + y]);
        if (M[name]) o.material = M[name];
    }
    grain.channel = 0;
    const shellGrain = grain.clone(); shellGrain.channel = 1;
    M.shell.roughnessMap = shellGrain;
    const ao = await picture(opts.ao, false);
    M.shell.aoMap = ao; M.shell.aoMapIntensity = 1;
    body.add(model);

    // parts the website draws itself: key light on the deck, the screen
    const flatPlane = (x0, z0, x1, z1, y) => new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    body.add(new Mesh(mapUV(flatPlane(AREA.x0, AREA.z0, AREA.x1, AREA.z1, 0.01), keyUV), M.well));
    const sg = new PlaneGeometry(SCR_W, SCR_H).rotateX(Math.PI / 2).translate(0, LID_Y0 + 0.03, SCR_Z0 + SCR_H / 2);
    pivot.add(new Mesh(mapUV(sg, (x, z) => [x / SCR_W + 0.5, (z - SCR_Z0) / SCR_H]), M.screen));
    body.position.set(0, T_REAR + 0.2, -D / 2);
    turn.add(body);
    scene.add(turn);

    const glow = new PointLight(0xffffff, 0, 60, 1.6);   // light from the screen on the keys
    glow.position.set(0, 15, 5);
    body.add(glow);

    const shadow = new Mesh(new PlaneGeometry(W * 1.42, D * 1.56).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: tex(shadowArt()), transparent: true, depthWrite: false, opacity: 0.5 }));
    shadow.position.y = -3.2;   // it floats: no table, only a faint shadow below
    turn.add(shadow);

    async function picture(url, flip) {
        const blob = await (await fetch(url)).blob();
        const bmp = await createImageBitmap(blob, flip ? { imageOrientation: 'flipY' } : {});
        const t = new Texture(bmp);
        t.flipY = false;
        t.colorSpace = NoColorSpace;
        t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
        t.anisotropy = aniso;
        t.needsUpdate = true;
        renderer.initTexture(t);
        return t;
    }

    // The backdrop is a part like the others, so it is prepared in the background too (scene.background is not).
    const back = { edge: { value: new Vector3() }, middle: { value: new Vector3() } };
    if (!opts.alpha) {
        const wall = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
            uniforms: back, depthTest: false, depthWrite: false,
            vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader: 'uniform vec3 edge,middle;varying vec2 vP;void main(){gl_FragColor=vec4(mix(middle,edge,min(1.,length(vP))),1.);}'
        }));
        wall.frustumCulled = false;
        wall.renderOrder = -1;
        scene.add(wall);
    }

    const camera = new PerspectiveCamera(24, 1, 10, 400);
    const screen = M.screen.uniforms;

    return {
        renderer, scene, camera, body, M,
        /* open: 0 closed, 1 open. yaw and pitch in radians. */
        pose(open, yaw, pitch) {
            const angle = open * OPEN;
            pivot.rotation.x = -angle;
            turn.rotation.y = yaw;
            const lit = Math.max(0, Math.min(1, (open - 0.18) / 0.4));
            screen.on.value = lit;
            glow.intensity = 60 * lit;
            // keep the whole notebook in view, at any angle and on any screen shape
            const tall = LID_Z1 * Math.sin(angle), reach = AXIS_Z - D / 2 + LID_Z1 * Math.cos(angle);
            const ty = (T_REAR + Math.max(tall, 0)) * 0.46;
            const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
            const tv = Math.tan(camera.fov * Math.PI / 360) * 0.96, th = tv * camera.aspect;
            let dist = 0;
            [[D / 2, -1.2], [-D / 2, -1.2], [reach, T_REAR + tall]].forEach(([z, y]) => [-W / 2, W / 2].forEach(x => {
                const right = x * cy + z * sy, depth = z * cy - x * sy, up = y - ty;
                const u = up * cp - depth * sp, f = up * sp + depth * cp;
                dist = Math.max(dist, f + Math.abs(right) / th, f + Math.abs(u) / tv);
            }));
            camera.position.set(0, ty + sp * dist, cp * dist);
            camera.lookAt(0, ty, 0);
        },
        size(w, h, dpr) {
            renderer.setPixelRatio(dpr);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        },
        /* edge matches the page, middle is the soft light behind the notebook */
        paper(edge, middle) {
            if (opts.alpha) { renderer.setClearColor(0, 0); return; }
            [[back.edge, edge], [back.middle, middle || edge]].forEach(([u, css]) => {
                const c = new Color(css).getRGB({}, SRGBColorSpace);
                u.value.set(c.r, c.g, c.b);
            });
        },
        /* colour (one step = one round), beat (radians), old and new pattern (0 to 4), blend, ripple centre */
        rgb(k) { time.uT.value = k.hue % 1; time.uB.value = k.beat; time.uP.value.set(k.a, k.b, k.mix); time.uC.value.set(k.x, k.y); },
        lift(cm) { body.position.y = T_REAR + 0.2 + cm; },      // floats up and down
        window(v) { screen.w.value = v; },     // 1 fills the screen, 0 is minimised
        shade(v) { shadow.material.opacity = v; },
        light(v) { scene.environmentIntensity = v; },
        /* show site a at scroll ya, with b sliding in by m (0 to 1) */
        show(a, ya, b, yb, m) {
            screen.a.value = a.tex; screen.ha.value = a.h; screen.ya.value = ya;
            b = b || a;
            screen.b.value = b.tex; screen.hb.value = b.h; screen.yb.value = yb; screen.m.value = m;
        },
        async load(url) {
            const t = await picture(url, true), bmp = t.image;
            return { tex: t, h: Math.min(1, (bmp.width * SCR_H / SCR_W) / bmp.height) };
        },
        /* compiles in the background, then sends textures and parts to the graphics chip a few at a time */
        async ready() {
            await renderer.compileAsync(scene, camera);
            for (const t of [M.keyTop.emissiveMap, M.well.map, grain, shellGrain, shadow.material.map]) { await breathe(); renderer.initTexture(t); }
            const all = [];
            scene.traverse(o => { if (o.isMesh) { all.push(o); o.visible = false; } });
            for (let i = 0; i < all.length; i += 3) {
                await breathe();
                all.slice(i, i + 3).forEach(o => { o.visible = true; });
                renderer.render(scene, camera);
            }
        },
        draw() { renderer.render(scene, camera); },
        drop() { renderer.dispose(); }
    };
}
