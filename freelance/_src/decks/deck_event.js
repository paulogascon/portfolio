const { makeDeck, iconPng } = require('./lib');
const { FaWandMagicSparkles, FaRegClock, FaUsers, FaMicrophone, FaDisplay, FaBolt, FaCloudArrowDown, FaPeopleGroup, FaWifi, FaPersonRunning, FaPlug, FaVideo, FaRegSquareCheck, FaLightbulb } = require('react-icons/fa6');

const THEME = {
    name: 'Lumen Launch',
    headFontFace: 'Calibri', bodyFontFace: 'Calibri',
    colors: {
        dk1: '2A2150', lt1: 'FFFFFF', dk2: '17102E', lt2: 'C9C1E8',
        accent1: 'C9F25D', accent2: '8C6CFF', accent3: 'FF7AB6', accent4: '4DD4E8', accent5: '8B84A8', accent6: '3A2F63',
        hlink: 'C9F25D', folHlink: '8B84A8',
    },
};
const X = THEME.colors;

(async () => {
    const d = makeDeck(THEME, { title: 'Lumen Notes 2.0 launch night: run of show (sample)', subject: 'Sample event run-of-show deck for a fictional product', footer: 'Lumen Notes 2.0 · Sample run-of-show deck, fictional product', darkContent: true });
    const { pres, C, T, card, circle, iconDot, add } = d;

    // 1. Title
    pres.addSection({ title: 'Overview' });
    let s = add('Title', 'Overview');
    s.addText('LAUNCH NIGHT · RUN OF SHOW', { placeholder: 'kicker' });
    s.addText('Lumen Notes 2.0', { placeholder: 'title' });
    s.addText('Friday, 6:00 to 9:00 PM · Main hall', { placeholder: 'sub' });
    // Glow motif: soft rings around a lime spark
    const rings = [[3.0, 80], [2.2, 65], [1.45, 45]];
    for (const [dd, tr] of rings) circle(s, 8.05 - dd / 2, 2.45 - dd / 2, dd, C.accent2, { fill: { color: C.accent2, transparency: tr }, objectName: 'glow ring' });
    await iconDot(s, FaLightbulb, 7.6, 2.0, 0.9, C.accent1, X.dk2, 'spark');
    s.addNotes('Run-of-show for a fictional product launch. Share with the crew the day before.');

    // 2. At a glance
    s = add('Content', 'Overview');
    s.addText('The night at a glance', { placeholder: 'title' });
    const g = [[FaRegClock, '3 hrs', 'doors to close'], [FaUsers, '180', 'guests on the list'], [FaMicrophone, '4', 'speakers on stage'], [FaDisplay, '1', 'live product demo']];
    const gc = [C.accent1, C.accent2, C.accent3, C.accent4];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + i * 2.25;
        card(s, x, 1.4, 2.05, 2.9, { objectName: g[i][2] + ' tile' });
        await iconDot(s, g[i][0], x + 0.25, 1.65, 0.6, gc[i], X.dk2, g[i][2]);
        T(s, g[i][1], { x: x + 0.25, y: 2.5, w: 1.7, h: 0.85, fontSize: 40, bold: true });
        T(s, g[i][2], { x: x + 0.25, y: 3.4, w: 1.7, h: 0.6, fontSize: 14, color: C.background2 });
    }
    T(s, 'Goal: every guest leaves having tried Lumen Notes 2.0 on their own phone.', { x: 0.6, y: 4.5, w: 8.8, h: 0.4, fontSize: 15, italic: true, color: C.accent1 });

    // 3. Run of show
    s = add('Content', 'Overview');
    s.addText('Run of show', { placeholder: 'title' });
    const ros = [['6:00', 'Doors open, welcome drinks', 'Guest desk'], ['6:30', 'Opening remarks', 'Host'], ['6:40', 'Keynote: why notes need a 2.0', 'Founder'], ['7:10', 'Live demo', 'Demo lead'], ['7:35', 'Panel and audience Q&A', 'Host'], ['8:10', 'Try-it booths and networking', 'Crew'], ['8:55', 'Thank-you and close', 'Host']];
    for (let i = 0; i < ros.length; i++) {
        const y = 1.28 + i * 0.52;
        const key = i === 3;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: 8.8, h: 0.44, rectRadius: 0.08, fill: { color: key ? C.accent6 : C.text1 }, line: { type: 'none' }, objectName: 'row ' + ros[i][0] });
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.72, y: y + 0.07, w: 0.8, h: 0.3, rectRadius: 0.15, fill: { color: key ? C.accent1 : C.accent2 }, line: { type: 'none' }, objectName: 'time ' + ros[i][0] });
        T(s, ros[i][0], { x: 0.72, y: y + 0.07, w: 0.8, h: 0.3, fontSize: 13, bold: true, color: key ? C.text2 : C.background1, align: 'center', valign: 'middle' });
        T(s, ros[i][1], { x: 1.75, y, w: 5.4, h: 0.44, fontSize: 15, bold: key, valign: 'middle' });
        T(s, ros[i][2], { x: 7.2, y, w: 2.0, h: 0.44, fontSize: 13, color: C.background2, align: 'right', valign: 'middle' });
    }

    // 4. Section
    pres.addSection({ title: 'The keynote' });
    s = add('Section', 'The keynote');
    s.addText('02', { placeholder: 'num' });
    s.addText('The keynote', { placeholder: 'title' });
    s.addText('Thirty minutes, four beats, one big reveal', { placeholder: 'sub' });

    // 5. Keynote arc
    s = add('Content', 'The keynote');
    s.addText('A keynote in four beats', { placeholder: 'title' });
    const beats = [['Hook', '3 min', 'A real story: the note you lost right when you needed it.'], ['Problem', '7 min', 'Notes are scattered across apps, chats and paper.'], ['Reveal', '12 min', 'Lumen Notes 2.0 on stage, with the live demo.'], ['Invite', '8 min', 'Scan the code, try it at the booths tonight.']];
    const bc = [C.accent4, C.accent3, C.accent1, C.accent2];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + i * 2.25, dy = (3 - i) * 0.3;
        if (i < 3) s.addShape(pres.shapes.LINE, { x: x + 0.55, y: 1.35 + (2 - i) * 0.3 + 0.275, w: 2.25 - 0.55, h: 0.3, flipV: true, line: { color: C.accent5, width: 1.5, dashType: 'dash' }, objectName: 'arc ' + (i + 1) });
        circle(s, x, 1.35 + dy, 0.55, bc[i], { objectName: beats[i][0] + ' beat' });
        T(s, String(i + 1), { x, y: 1.35 + dy, w: 0.55, h: 0.55, fontSize: 18, bold: true, color: C.text2, align: 'center', valign: 'middle' });
        T(s, beats[i][0], { x, y: 3.0, w: 2.0, h: 0.45, fontSize: 22, bold: true });
        T(s, beats[i][1], { x, y: 3.45, w: 2.0, h: 0.3, fontSize: 13, bold: true, color: bc[i] });
        T(s, beats[i][2], { x, y: 3.8, w: 1.95, h: 0.9, fontSize: 14, color: C.background2 });
    }

    // 6. Features
    s = add('Content', 'The keynote');
    s.addText('Three features to show on stage', { placeholder: 'title' });
    const ft = [[FaBolt, C.accent1, 'Quick capture', 'Press and hold to save a voice note that turns into text.'], [FaCloudArrowDown, C.accent4, 'Works offline', 'Write anywhere. Notes sync the moment you are back online.'], [FaPeopleGroup, C.accent3, 'Shared spaces', 'Plan with your team in one space, with live edits.']];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0;
        card(s, x, 1.35, 2.8, 3.3, { objectName: ft[i][2] + ' card' });
        await iconDot(s, ft[i][0], x + 0.3, 1.65, 0.75, ft[i][1], X.dk2, ft[i][2]);
        T(s, ft[i][2], { x: x + 0.3, y: 2.65, w: 2.3, h: 0.45, fontSize: 20, bold: true });
        T(s, ft[i][3], { x: x + 0.3, y: 3.15, w: 2.25, h: 1.2, fontSize: 14, color: C.background2 });
    }

    // 7. Roles
    pres.addSection({ title: 'Crew and backup' });
    s = add('Content', 'Crew and backup');
    s.addText('Who owns what', { placeholder: 'title' });
    const hdr = (t) => ({ text: t, options: { bold: true, color: C.text2, fill: { color: C.accent1 }, fontSize: 14 } });
    const cell = (t, o = {}) => ({ text: t, options: Object.assign({ fontSize: 14, color: C.background1, fill: { color: C.text1 } }, o) });
    s.addTable([
        [hdr('Role'), hdr('Owns'), hdr('Key cue')],
        [cell('Host', { bold: true }), cell('Stage flow and timing'), cell('Calls each segment on time')],
        [cell('Stage manager', { bold: true }), cell('Speakers, mics, walk-ons'), cell('Five-minute call before each talk')],
        [cell('Demo lead', { bold: true }), cell('Live demo and backup video'), cell('Thumbs up to the host at 7:08')],
        [cell('Tech lead', { bold: true }), cell('Screens, sound, Wi-Fi'), cell('Sound check at 5:15 PM')],
        [cell('Guest desk', { bold: true }), cell('Check-in and badges'), cell('Headcount to the host at 6:25')],
    ], { x: 0.6, y: 1.3, w: 8.8, colW: [2.1, 3.2, 3.5], rowH: 0.55, border: { type: 'solid', pt: 1, color: X.dk2 }, valign: 'middle', margin: [0, 0.14, 0, 0.14], objectName: 'roles table' });

    // 8. Checklist
    s = add('Content', 'Crew and backup');
    s.addText('Stage and tech checklist', { placeholder: 'title' });
    const ck = [['Stage, by 5:00 PM', FaMicrophone, ['Two handheld mics and one spare', 'Clicker with fresh batteries', 'Water for every speaker']], ['Tech, by 5:30 PM', FaDisplay, ['Slides loaded on two laptops', 'Backup demo video on a USB drive', 'Wi-Fi tested from the stage']]];
    for (let i = 0; i < 2; i++) {
        const x = 0.6 + i * 4.5;
        card(s, x, 1.3, 4.3, 3.4, { objectName: ck[i][0] + ' card' });
        await iconDot(s, ck[i][1], x + 0.3, 1.55, 0.55, C.accent2, 'FFFFFF', ck[i][0]);
        T(s, ck[i][0], { x: x + 1.0, y: 1.55, w: 3.1, h: 0.55, fontSize: 18, bold: true, valign: 'middle' });
        for (let j = 0; j < 3; j++) {
            const y = 2.35 + j * 0.7;
            s.addImage({ data: await iconPng(FaRegSquareCheck, X.accent1), x: x + 0.38, y: y + 0.04, w: 0.32, h: 0.32, altText: 'check' });
            T(s, ck[i][2][j], { x: x + 0.9, y, w: 3.2, h: 0.45, fontSize: 15, valign: 'middle' });
        }
    }

    // 9. Contingencies
    s = add('Content', 'Crew and backup');
    s.addText('If something goes wrong', { placeholder: 'title' });
    const cg = [[FaWifi, C.accent3, 'Wi-Fi drops during the demo', 'Demo lead plays the backup video. Host keeps talking over it.'], [FaPersonRunning, C.accent4, 'A speaker runs late', 'Host moves the panel up and the talk to after the demo.'], [FaPlug, C.accent1, 'A screen loses power', 'Tech lead switches to the second laptop within one minute.'], [FaVideo, C.accent2, 'The live stream fails', 'Keep the room going. Post the recording the next morning.']];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + (i % 2) * 4.5, y = 1.3 + Math.floor(i / 2) * 1.75;
        card(s, x, y, 4.3, 1.55, { objectName: cg[i][2] });
        await iconDot(s, cg[i][0], x + 0.3, y + 0.42, 0.7, cg[i][1], X.dk2, cg[i][2]);
        T(s, cg[i][2], { x: x + 1.25, y: y + 0.22, w: 2.85, h: 0.45, fontSize: 16, bold: true });
        T(s, cg[i][3], { x: x + 1.25, y: y + 0.68, w: 2.85, h: 0.75, fontSize: 14, color: C.background2 });
    }

    // 10. Close
    pres.addSection({ title: 'Close' });
    s = add('Closing', 'Close');
    s.addText('See you on launch night', { placeholder: 'title' });
    T(s, 'Crew call: 4:30 PM at the main hall · events@lumen.example', { x: 0.6, y: 2.45, w: 8.6, h: 0.45, fontSize: 18, color: C.accent1 });
    T(s, 'Lumen Notes is a fictional product. Design sample by Paulo Creative Studio.', { x: 0.6, y: 3.0, w: 8, h: 0.5, fontSize: 14, color: C.background2 });
    await iconDot(s, FaWandMagicSparkles, 8.4, 3.85, 0.85, C.accent2, 'FFFFFF', 'sparkles');

    await d.save(process.argv[2]);
})().catch(e => { console.error(e); process.exit(1); });
