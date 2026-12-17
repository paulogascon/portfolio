const { makeDeck } = require('./lib');
const { FaBullseye, FaBolt, FaHandshake, FaTrashCan, FaShareFromSquare, FaCheck, FaCalendarDays, FaEnvelope, FaRegSquareCheck, FaStopwatch, FaXmark } = require('react-icons/fa6');

const THEME = {
    name: 'Inbox to Zero',
    headFontFace: 'Cambria', bodyFontFace: 'Calibri',
    colors: {
        dk1: '1C2B26', lt1: 'FFFFFF', dk2: '0F3B30', lt2: 'EAF4EF',
        accent1: 'F2B33D', accent2: '2E9E6E', accent3: 'E86A4F', accent4: '5AA9C8', accent5: '7C8F87', accent6: 'CFE6DB',
        hlink: '2E9E6E', folHlink: '7C8F87',
    },
};
const X = THEME.colors;

(async () => {
    const d = makeDeck(THEME, { title: 'Inbox to Zero: team training (sample)', subject: 'Sample training deck', footer: 'Inbox to Zero · Sample training deck' });
    const { pres, C, T, card, circle, iconDot, add } = d;

    // 1. Title
    pres.addSection({ title: 'Opening' });
    let s = add('Title', 'Opening');
    s.addText('TEAM TRAINING · 45 MINUTES', { placeholder: 'kicker' });
    s.addText('Inbox to Zero', { placeholder: 'title' });
    s.addText('A calm email routine for remote teams', { placeholder: 'sub' });
    // Motif: a stack of mail that ends in a check
    for (let i = 0; i < 3; i++) {
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.55 + i * 0.22, y: 1.25 + i * 0.32, w: 2.3, h: 1.45, rectRadius: 0.12, fill: { color: i === 2 ? C.background1 : C.accent6, transparency: i === 2 ? 0 : 40 + (1 - i) * 25 }, line: { type: 'none' }, objectName: 'mail ' + (i + 1) });
    }
    s.addShape(pres.shapes.LINE, { x: 7.11, y: 2.07, w: 1.09, h: 0.55, line: { color: C.accent5, width: 1.5 } });
    s.addShape(pres.shapes.LINE, { x: 8.2, y: 2.07, w: 1.09, h: 0.55, flipH: true, line: { color: C.accent5, width: 1.5 } });
    await iconDot(s, FaCheck, 8.65, 3.1, 0.8, C.accent1, X.dk2, 'done');
    s.addNotes('Welcome. In 45 minutes everyone leaves with one routine, four decisions and a shared label set.');

    // 2. Agenda
    s = add('Content', 'Opening');
    s.addText('What we will cover', { placeholder: 'title' });
    const ag = [['Why a routine matters', '5 min'], ['Decide once: the four Ds', '15 min'], ['Labels and templates', '15 min'], ['Practice and next steps', '10 min']];
    for (let i = 0; i < 4; i++) {
        const y = 1.4 + i * 0.86;
        card(s, 0.6, y, 8.8, 0.7, { flat: true, objectName: 'agenda ' + (i + 1) });
        circle(s, 0.8, y + 0.12, 0.46, C.text2, { objectName: 'agenda number ' + (i + 1) });
        T(s, String(i + 1), { x: 0.8, y: y + 0.12, w: 0.46, h: 0.46, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle' });
        T(s, ag[i][0], { x: 1.5, y: y, w: 6, h: 0.7, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
        T(s, ag[i][1], { x: 7.9, y: y, w: 1.3, h: 0.7, fontSize: 14, color: C.accent5, valign: 'middle', align: 'right' });
    }

    // 3. Why
    s = add('Content', 'Opening');
    s.addText('A routine protects three things', { placeholder: 'title' });
    const why = [[FaBullseye, 'Focus', 'Check mail at set times, not all day, so deep work has room to happen.'], [FaBolt, 'Speed', 'Every message gets one decision, so nothing sits half-read for days.'], [FaHandshake, 'Trust', 'Clients and teammates know when they will hear back, every time.']];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0;
        await iconDot(s, why[i][0], x, 1.5, 0.85, C.text2, X.accent1, why[i][1]);
        T(s, why[i][1], { x, y: 2.6, w: 2.6, h: 0.5, fontSize: 24, bold: true, color: C.text2, fontFace: THEME.headFontFace });
        T(s, why[i][2], { x, y: 3.15, w: 2.6, h: 1.2, fontSize: 15 });
    }

    // 4. Section
    pres.addSection({ title: 'The daily routine' });
    s = add('Section', 'The daily routine');
    s.addText('01', { placeholder: 'num' });
    s.addText('The daily routine', { placeholder: 'title' });
    s.addText('Two passes a day, one decision per message', { placeholder: 'sub' });

    // 5. Four Ds
    s = add('Content', 'The daily routine');
    s.addText('Decide once with the four Ds', { placeholder: 'title' });
    const ds = [[FaTrashCan, 'Delete', 'Newsletters, FYIs and anything with no action. Archive it now.', C.accent3, X.accent3], [FaShareFromSquare, 'Delegate', 'Someone else owns it. Forward with a clear ask and a date.', C.accent4, X.accent4], [FaCheck, 'Do', 'Under two minutes? Reply or act right away.', C.accent2, X.accent2], [FaCalendarDays, 'Defer', 'Needs real time. Book it on your calendar, then label it.', C.accent1, X.accent1]];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + (i % 2) * 4.5, y = 1.35 + Math.floor(i / 2) * 1.75;
        card(s, x, y, 4.3, 1.55, { objectName: ds[i][1] + ' card' });
        await iconDot(s, ds[i][0], x + 0.3, y + 0.42, 0.7, ds[i][3], 'FFFFFF', ds[i][1]);
        T(s, ds[i][1], { x: x + 1.25, y: y + 0.25, w: 2.8, h: 0.45, fontSize: 20, bold: true, color: C.text2, fontFace: THEME.headFontFace });
        T(s, ds[i][2], { x: x + 1.25, y: y + 0.72, w: 2.85, h: 0.75, fontSize: 14 });
    }

    // 6. Two-minute rule
    s = add('Content', 'The daily routine');
    s.addText('The two-minute rule', { placeholder: 'title' });
    circle(s, 0.75, 1.4, 3.0, C.text2, { objectName: 'two minutes' });
    T(s, '2', { x: 0.75, y: 1.65, w: 3.0, h: 1.6, fontSize: 96, bold: true, color: C.accent1, align: 'center', valign: 'middle', fontFace: THEME.headFontFace });
    T(s, 'minutes', { x: 0.75, y: 3.2, w: 3.0, h: 0.45, fontSize: 18, color: C.background1, align: 'center' });
    T(s, 'If a reply takes less than two minutes, send it now.', { x: 4.4, y: 1.5, w: 5.0, h: 0.9, fontSize: 22, bold: true, color: C.text2, fontFace: THEME.headFontFace });
    T(s, 'Filing it, re-reading it later and remembering it again costs more than the reply itself.', { x: 4.4, y: 2.45, w: 4.9, h: 0.8, fontSize: 15 });
    await iconDot(s, FaStopwatch, 4.4, 3.5, 0.6, C.background2, X.dk2, 'timer');
    T(s, 'Longer than two minutes? Defer it to a calendar block.', { x: 5.15, y: 3.5, w: 4.2, h: 0.6, fontSize: 14, valign: 'middle', italic: true });

    // 7. Labels table
    pres.addSection({ title: 'Labels and templates' });
    s = add('Content', 'Labels and templates');
    s.addText('Labels that everyone reads the same way', { placeholder: 'title' });
    const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 14 } });
    const cell = (t, o = {}) => ({ text: t, options: Object.assign({ fontSize: 14, color: C.text1 }, o) });
    const rows = [
        [hdr('Label'), hdr('Meaning'), hdr('Clear it when')],
        [cell('Action', { bold: true, color: C.accent3 }), cell('I owe a reply or a task'), cell('The reply is sent')],
        [cell('Waiting', { bold: true, color: C.accent4 }), cell('Someone else owes me'), cell('Their answer arrives')],
        [cell('Read later', { bold: true, color: C.accent2 }), cell('Useful, not urgent'), cell('Friday review')],
        [cell('Reference', { bold: true, color: C.accent5 }), cell('Keep for the record'), cell('Never, it is an archive')],
    ];
    s.addTable(rows, { x: 0.6, y: 1.4, w: 8.8, colW: [2.2, 3.5, 3.1], rowH: 0.58, border: { type: 'solid', pt: 0.75, color: X.lt2 }, fill: { color: C.background1 }, valign: 'middle', margin: [0, 0.15, 0, 0.15], objectName: 'label table' });

    // 8. Templates before / after
    s = add('Content', 'Labels and templates');
    s.addText('Templates turn ten minutes into one', { placeholder: 'title' });
    const ba = [['Before', FaXmark, C.accent3, 'Hi! So sorry for the delay, I was checking on this and I think we can probably do Tuesday or maybe Wednesday, let me know what works and I will try to confirm soon…'], ['After', FaCheck, C.accent2, 'Hi Maria, Tuesday 10:00 AM (your time) is booked. The invite is in your calendar. Reply here if you need another slot.']];
    for (let i = 0; i < 2; i++) {
        const x = 0.6 + i * 4.5;
        card(s, x, 1.35, 4.3, 3.35, { objectName: ba[i][0] + ' card' });
        await iconDot(s, ba[i][1], x + 0.3, 1.6, 0.55, ba[i][2], 'FFFFFF', ba[i][0]);
        T(s, ba[i][0], { x: x + 1.0, y: 1.6, w: 2.5, h: 0.55, fontSize: 20, bold: true, color: C.text2, valign: 'middle', fontFace: THEME.headFontFace });
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 0.3, y: 2.35, w: 3.7, h: 2.05, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: C.accent6, width: 1 } });
        T(s, ba[i][3], { x: x + 0.5, y: 2.5, w: 3.3, h: 1.8, fontSize: 14, italic: i === 0, color: i === 0 ? C.accent5 : C.text1 });
    }

    // 9. Practice
    pres.addSection({ title: 'Practice' });
    s = add('Content', 'Practice');
    s.addText('Practice: clear a sample inbox', { placeholder: 'title' });
    const pr = ['Open the practice inbox with 30 messages', 'Give each message one of the four Ds', 'Apply a label to everything you keep', 'Send two replies using a template'];
    for (let i = 0; i < 4; i++) {
        await iconDot(s, FaRegSquareCheck, 0.6, 1.45 + i * 0.8, 0.55, C.background2, X.dk2, 'step ' + (i + 1));
        T(s, pr[i], { x: 1.35, y: 1.45 + i * 0.8, w: 4.6, h: 0.55, fontSize: 16, valign: 'middle' });
    }
    card(s, 6.4, 1.45, 3.0, 2.95, { fill: { color: C.text2 }, objectName: 'timer card' });
    await iconDot(s, FaEnvelope, 7.45, 1.75, 0.9, C.accent1, X.dk2, 'inbox');
    T(s, '10 min', { x: 6.4, y: 2.8, w: 3.0, h: 0.7, fontSize: 36, bold: true, color: C.background1, align: 'center', fontFace: THEME.headFontFace });
    T(s, 'Work in pairs, then compare labels', { x: 6.7, y: 3.5, w: 2.4, h: 0.6, fontSize: 13, color: C.accent6, align: 'center' });

    // 10. Close
    pres.addSection({ title: 'Close' });
    s = add('Closing', 'Close');
    s.addText('Your next steps', { placeholder: 'title' });
    const nx = ['Block two inbox passes in your calendar', 'Add the four shared labels today', 'Save your three most common replies as templates'];
    for (let i = 0; i < 3; i++) {
        circle(s, 0.6, 2.55 + i * 0.7, 0.42, C.accent1, { objectName: 'next ' + (i + 1) });
        T(s, String(i + 1), { x: 0.6, y: 2.55 + i * 0.7, w: 0.42, h: 0.42, fontSize: 15, bold: true, color: C.text2, align: 'center', valign: 'middle' });
        T(s, nx[i], { x: 1.25, y: 2.55 + i * 0.7, w: 7.5, h: 0.42, fontSize: 18, color: C.background1, valign: 'middle' });
    }

    await d.save(process.argv[2]);
})().catch(e => { console.error(e); process.exit(1); });
