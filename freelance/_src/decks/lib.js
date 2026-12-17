// Shared helpers for the four Creative Studio sample decks.
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
// apply_theme.js writes the THEME colours into the saved .pptx (pptxgenjs cannot).
// Point APPLY_THEME at it, or PPTX_SKILL at the folder that holds scripts/apply_theme.js.
const APPLY_THEME = process.env.APPLY_THEME || (process.env.PPTX_SKILL && process.env.PPTX_SKILL + '/scripts/apply_theme.js');
if (!APPLY_THEME) throw new Error('Set APPLY_THEME to the path of apply_theme.js');
const { applyTheme } = require(APPLY_THEME);

const W = 10, H = 5.625, MX = 0.6;

async function iconPng(Icon, hex, px = 256) {
    const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Icon, { color: '#' + hex, size: px }));
    const buf = await sharp(Buffer.from(svg)).resize(px, px).png().toBuffer();
    return 'image/png;base64,' + buf.toString('base64');
}

function makeDeck(theme, meta) {
    const pres = new pptxgen();
    pres.layout = 'LAYOUT_16x9';
    pres.author = 'Paulo Creative Studio';
    pres.company = 'Paulo Creative Studio';
    pres.title = meta.title;
    pres.subject = meta.subject;
    pres.theme = { headFontFace: theme.headFontFace, bodyFontFace: theme.bodyFontFace };
    const C = pres.SchemeColor;
    const dark = !!meta.darkContent;
    const ink = dark ? C.background1 : C.text1;     // body text on content slides
    const head = dark ? C.background1 : C.text2;    // titles on content slides
    const muted = dark ? C.background2 : C.text1;

    // Layouts ------------------------------------------------------------
    pres.defineSlideMaster({
        title: 'Title',
        background: { color: C.text2 },
        objects: [
            { placeholder: { options: { name: 'kicker', type: 'body', x: MX, y: 1.25, w: 6.2, h: 0.4, fontSize: 12, bold: true, color: C.accent1, charSpacing: 3, margin: 0, valign: 'bottom', align: 'left' }, text: '' } },
            { placeholder: { options: { name: 'title', type: 'title', x: MX, y: 1.7, w: 6.2, h: 1.35, fontSize: 52, bold: true, color: C.background1, margin: 0, valign: 'top', align: 'left', fontFace: theme.headFontFace }, text: '' } },
            { placeholder: { options: { name: 'sub', type: 'body', x: MX, y: 3.05, w: 5.4, h: 0.9, fontSize: 18, color: C.background2, margin: 0, valign: 'top', align: 'left' }, text: '' } },
            { text: { text: meta.footer, options: { x: MX, y: 5.0, w: 6, h: 0.3, fontSize: 10, color: C.background2, margin: 0 } } },
        ],
    });
    pres.defineSlideMaster({
        title: 'Section',
        background: { color: C.text2 },
        objects: [
            { placeholder: { options: { name: 'num', type: 'body', x: MX, y: 1.45, w: 3, h: 1.0, fontSize: 60, bold: true, color: C.accent1, margin: 0, valign: 'bottom', align: 'left', fontFace: theme.headFontFace }, text: '' } },
            { placeholder: { options: { name: 'title', type: 'title', x: MX, y: 2.5, w: 8.2, h: 1.0, fontSize: 40, bold: true, color: C.background1, margin: 0, valign: 'top', align: 'left', fontFace: theme.headFontFace }, text: '' } },
            { placeholder: { options: { name: 'sub', type: 'body', x: MX, y: 3.5, w: 7, h: 0.6, fontSize: 16, color: C.background2, margin: 0, valign: 'top', align: 'left' }, text: '' } },
        ],
        slideNumber: { x: 9.0, y: 5.1, w: 0.4, h: 0.25, fontSize: 10, color: C.background2, align: 'right' },
    });
    pres.defineSlideMaster({
        title: 'Content',
        background: { color: dark ? C.text2 : C.background1 },
        objects: [
            { placeholder: { options: { name: 'title', type: 'title', x: MX, y: 0.38, w: 8.8, h: 0.75, fontSize: 28, bold: true, color: head, margin: 0, valign: 'middle', align: 'left', fontFace: theme.headFontFace }, text: '' } },
            { text: { text: meta.footer, options: { x: MX, y: 5.12, w: 6, h: 0.25, fontSize: 10, color: muted, margin: 0, transparency: 35 } } },
        ],
        slideNumber: { x: 9.0, y: 5.12, w: 0.4, h: 0.25, fontSize: 10, color: muted, align: 'right' },
    });
    pres.defineSlideMaster({
        title: 'Closing',
        background: { color: C.text2 },
        objects: [
            { placeholder: { options: { name: 'title', type: 'title', x: MX, y: 0.9, w: 8.8, h: 1.3, fontSize: 40, bold: true, color: C.background1, margin: 0, valign: 'bottom', align: 'left', fontFace: theme.headFontFace }, text: '' } },
            { text: { text: meta.footer, options: { x: MX, y: 5.0, w: 6, h: 0.3, fontSize: 10, color: C.background2, margin: 0 } } },
        ],
    });

    // Building blocks ----------------------------------------------------
    const T = (slide, text, o) => slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: ink, valign: 'top' }, o));
    const shadow = () => ({ type: 'outer', color: '000000', opacity: dark ? 0.35 : 0.12, blur: 8, offset: 2, angle: 90 });
    const card = (slide, x, y, w, h, o = {}) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, Object.assign({ x, y, w, h, rectRadius: 0.12, fill: { color: dark ? C.text1 : C.background2 }, line: { type: 'none' }, shadow: o.flat ? undefined : shadow() }, o));
    const circle = (slide, x, y, d, color, o = {}) => slide.addShape(pres.shapes.OVAL, Object.assign({ x, y, w: d, h: d, fill: { color }, line: { type: 'none' } }, o));
    async function iconDot(slide, Icon, x, y, d, circleColor, iconHex, name) {
        circle(slide, x, y, d, circleColor, { objectName: name ? name + ' circle' : undefined });
        const s = d * 0.52;
        slide.addImage({ data: await iconPng(Icon, iconHex), x: x + (d - s) / 2, y: y + (d - s) / 2, w: s, h: s, altText: name || '' });
    }
    function add(layout, section) { return pres.addSlide({ masterName: layout, sectionTitle: section }); }
    async function save(file) {
        await pres.writeFile({ fileName: file });
        await applyTheme(file, theme);
    }
    return { pres, C, T, card, circle, iconDot, add, save, ink, head, muted, dark, W, H, MX };
}

module.exports = { makeDeck, iconPng, W, H, MX };
