const { makeDeck } = require('./lib');
const { FaRegClock, FaLayerGroup, FaRightLeft, FaCheck, FaPlug, FaScaleBalanced, FaRotate, FaFlagCheckered } = require('react-icons/fa6');

const THEME = {
    name: 'Tandem',
    headFontFace: 'Calibri', bodyFontFace: 'Calibri',
    colors: {
        dk1: '1A1F2E', lt1: 'FFFFFF', dk2: '121935', lt2: 'EEF1FA',
        accent1: 'FF6B4A', accent2: 'FFC24B', accent3: '5B8DEF', accent4: '2BB39A', accent5: '8A93B2', accent6: 'C9D3F2',
        hlink: '5B8DEF', folHlink: '8A93B2',
    },
};
const X = THEME.colors;

(async () => {
    const d = makeDeck(THEME, { title: 'Tandem: seed pitch deck (sample)', subject: 'Sample pitch deck for a fictional company', footer: 'Tandem · Sample pitch deck for a fictional company' });
    const { pres, C, T, card, circle, iconDot, add } = d;

    // 1. Title
    pres.addSection({ title: 'Opening' });
    let s = add('Title', 'Opening');
    s.addText('SEED ROUND · SAMPLE PITCH DECK', { placeholder: 'kicker' });
    s.addText('Tandem', { placeholder: 'title' });
    s.addText('One calendar for teams that never share a time zone', { placeholder: 'sub' });
    // Orbit motif: three time zones around one fair slot
    s.addShape(pres.shapes.OVAL, { x: 6.55, y: 0.95, w: 3.0, h: 3.0, fill: { type: 'none' }, line: { color: C.accent6, width: 1, transparency: 55 }, objectName: 'orbit outer' });
    s.addShape(pres.shapes.OVAL, { x: 7.2, y: 1.6, w: 1.7, h: 1.7, fill: { type: 'none' }, line: { color: C.accent6, width: 1, transparency: 35 }, objectName: 'orbit inner' });
    circle(s, 7.67, 2.07, 0.76, C.accent1, { objectName: 'fair slot' });
    s.addText('9:00', { isTextBox: true, x: 7.67, y: 2.07, w: 0.76, h: 0.76, align: 'center', valign: 'middle', fontSize: 14, bold: true, color: C.background1, margin: 0 });
    const cities = [['Manila', '9:00 AM', 6.25, 0.75], ['London', '1:00 AM', 8.75, 2.55], ['New York', '8:00 PM', 6.45, 3.55]];
    for (const [city, time, x, y] of cities) {
        circle(s, x + 0.25, y + 0.32, 0.16, C.accent2, { objectName: city + ' dot' });
        T(s, [{ text: city, options: { bold: true, breakLine: true } }, { text: time }], { x: x + 0.5, y: y + 0.17, w: 1.2, h: 0.5, fontSize: 12, color: C.background1 });
    }
    s.addNotes('Open with the promise: one calendar for teams spread across time zones. This is a sample deck for a fictional company.');

    // 2. Problem
    pres.addSection({ title: 'Problem and solution' });
    s = add('Content', 'Problem and solution');
    s.addText('Remote teams lose hours just finding a time', { placeholder: 'title' });
    const probs = [
        [FaRegClock, '2 AM meetings', 'Someone always takes the graveyard slot, and it is usually the same person.'],
        [FaLayerGroup, 'Five tools, one slot', 'Calendars, chat, email and spreadsheets each hold part of the answer.'],
        [FaRightLeft, 'Lost handoffs', 'Work stalls between shifts because nobody owns the next step.'],
    ];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0;
        card(s, x, 1.45, 2.75, 3.2, { objectName: 'problem card ' + (i + 1) });
        await iconDot(s, probs[i][0], x + 0.3, 1.75, 0.72, C.text2, X.accent2, probs[i][1]);
        T(s, probs[i][1], { x: x + 0.3, y: 2.7, w: 2.25, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
        T(s, probs[i][2], { x: x + 0.3, y: 3.2, w: 2.2, h: 1.3, fontSize: 14 });
    }
    s.addNotes('Three pains we heard again and again from distributed teams.');

    // 3. Solution with a product mock
    s = add('Content', 'Problem and solution');
    s.addText('Tandem finds the fair slot in one click', { placeholder: 'title' });
    const wins = ['Sees every teammate’s working hours', 'Rotates the early and late slots fairly', 'Books, reminds and hands off in one place'];
    for (let i = 0; i < 3; i++) {
        await iconDot(s, FaCheck, 0.6, 1.6 + i * 0.95, 0.5, C.accent4, 'FFFFFF', 'check');
        T(s, wins[i], { x: 1.3, y: 1.6 + i * 0.95, w: 3.0, h: 0.5, fontSize: 16, valign: 'middle' });
    }
    card(s, 4.75, 1.35, 4.65, 3.4, { fill: { color: C.text2 }, objectName: 'app mock' });
    const rows = [['Manila', 1], ['London', 4], ['New York', 7]];
    const hours = 10, gx = 6.0, cw = 0.3;
    for (let r = 0; r < 3; r++) {
        T(s, rows[r][0], { x: 5.0, y: 2.0 + r * 0.7, w: 1.0, h: 0.4, fontSize: 12, color: C.background1, valign: 'middle' });
        for (let h = 0; h < hours; h++) {
            const working = ((h + rows[r][1]) % 10) < 6;
            s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: gx + h * cw + 0.03, y: 2.05 + r * 0.7, w: cw - 0.06, h: 0.3, rectRadius: 0.05, fill: { color: working ? C.accent3 : C.text1 }, line: { type: 'none' } });
        }
    }
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: gx + 3 * cw - 0.02, y: 1.9, w: cw + 0.04, h: 2.2, rectRadius: 0.06, fill: { type: 'none' }, line: { color: C.accent1, width: 2.25 }, objectName: 'best slot' });
    T(s, 'Best slot', { x: gx + 3 * cw - 0.6, y: 1.5, w: 1.5, h: 0.3, fontSize: 11, bold: true, color: C.accent1, align: 'center' });
    T(s, 'Blue = working hours', { x: 5.0, y: 4.25, w: 3.5, h: 0.3, fontSize: 10, color: C.accent6 });
    s.addNotes('The product picks the slot that is fair over time, not just the one that fits today.');

    // 4. How it works
    s = add('Content', 'Problem and solution');
    s.addText('How it works', { placeholder: 'title' });
    const steps = [[FaPlug, 'Connect calendars', 'Google and Microsoft 365 calendars sync in under a minute.'], [FaScaleBalanced, 'Set fairness rules', 'Choose core hours and how often anyone joins early or late.'], [FaRotate, 'Book and rotate', 'Tandem books the slot and rotates it next time.']];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0;
        circle(s, x, 1.55, 0.55, C.accent1, { objectName: 'step ' + (i + 1) });
        T(s, String(i + 1), { x, y: 1.55, w: 0.55, h: 0.55, fontSize: 20, bold: true, color: C.background1, align: 'center', valign: 'middle' });
        if (i < 2) s.addShape(pres.shapes.LINE, { x: x + 0.75, y: 1.825, w: 2.05, h: 0, line: { color: C.accent5, width: 1.5, dashType: 'dash', endArrowType: 'triangle' } });
        card(s, x, 2.4, 2.75, 2.25, { objectName: 'step card ' + (i + 1) });
        await iconDot(s, steps[i][0], x + 0.3, 2.65, 0.6, C.background1, X.dk2, steps[i][1]);
        T(s, steps[i][1], { x: x + 0.3, y: 3.4, w: 2.2, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
        T(s, steps[i][2], { x: x + 0.3, y: 3.8, w: 2.2, h: 0.8, fontSize: 14 });
    }

    // 5. Market
    pres.addSection({ title: 'Business' });
    s = add('Content', 'Business');
    s.addText('A large, under-served market', { placeholder: 'title' });
    const ring = [[0.6, 1.25, 3.7, C.accent6, 'TAM  $4.2B'], [1.25, 1.9, 2.4, C.accent3, 'SAM  $1.1B'], [1.85, 2.5, 1.2, C.accent1, 'SOM']];
    for (const [x, y, dd, col, label] of ring) circle(s, x, y, dd, col, { objectName: label });
    T(s, 'TAM $4.2B', { x: 1.6, y: 1.45, w: 1.7, h: 0.35, fontSize: 14, bold: true, color: C.text2, align: 'center' });
    T(s, 'SAM $1.1B', { x: 1.6, y: 2.05, w: 1.7, h: 0.35, fontSize: 14, bold: true, color: C.background1, align: 'center' });
    T(s, '$90M', { x: 1.85, y: 2.85, w: 1.2, h: 0.5, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle' });
    const mk = [['Total market', 'All teams of 10+ working across two or more time zones.'], ['Serviceable', 'Teams already on Google or Microsoft 365 calendars.'], ['Obtainable in 3 years', 'Agencies, support desks and remote-first startups.']];
    for (let i = 0; i < 3; i++) {
        T(s, mk[i][0], { x: 5.0, y: 1.45 + i * 1.05, w: 4.3, h: 0.35, fontSize: 17, bold: true, color: C.text2 });
        T(s, mk[i][1], { x: 5.0, y: 1.8 + i * 1.05, w: 4.3, h: 0.55, fontSize: 14 });
    }
    T(s, 'Illustrative figures for a sample deck', { x: 5.0, y: 4.65, w: 4.3, h: 0.3, fontSize: 10, italic: true, color: C.accent5 });

    // 6. Pricing
    s = add('Content', 'Business');
    s.addText('Simple per-seat pricing', { placeholder: 'title' });
    const tiers = [['Starter', 'Free', 'Up to 5 people', ['3 time zones', 'Fair-slot finder', 'Email reminders'], false], ['Team', '$8', 'per seat / month', ['Unlimited time zones', 'Rotation rules', 'Slack and Teams handoffs'], true], ['Business', '$14', 'per seat / month', ['SSO and admin roles', 'Usage reports', 'Priority support'], false]];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0, hot = tiers[i][4];
        card(s, x, 1.35, 2.75, 3.4, { fill: { color: hot ? C.text2 : C.background2 }, objectName: tiers[i][0] + ' tier' });
        const fg = hot ? C.background1 : C.text2;
        T(s, tiers[i][0], { x: x + 0.3, y: 1.6, w: 2.2, h: 0.35, fontSize: 15, bold: true, color: hot ? C.accent2 : C.accent1 });
        T(s, tiers[i][1], { x: x + 0.3, y: 1.95, w: 2.2, h: 0.7, fontSize: 36, bold: true, color: fg });
        T(s, tiers[i][2], { x: x + 0.3, y: 2.62, w: 2.2, h: 0.3, fontSize: 12, color: hot ? C.accent6 : C.accent5 });
        T(s, tiers[i][3].map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < 2 } })), { x: x + 0.3, y: 3.1, w: 2.25, h: 1.4, fontSize: 14, color: fg, paraSpaceAfter: 6 });
    }

    // 7. Traction chart
    s = add('Content', 'Business');
    s.addText('Early traction', { placeholder: 'title' });
    const weeks = Array.from({ length: 12 }, (_, i) => 'W' + (i + 1));
    s.addChart(pres.charts.LINE, [{ name: 'Active teams', labels: weeks, values: [34, 41, 47, 52, 61, 70, 78, 89, 97, 108, 124, 139] }], {
        x: 0.6, y: 1.3, w: 5.6, h: 3.55, chartColors: [X.accent1], lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 7,
        showTitle: true, title: 'Weekly active teams (illustrative)', titleFontSize: 13, titleColor: X.dk1, titleFontFace: '+mn-lt',
        showLegend: false, catAxisLabelColor: X.accent5, valAxisLabelColor: X.accent5, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10,
        catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', valGridLine: { color: 'E3E7F2', size: 0.75 }, catGridLine: { style: 'none' },
        showValue: false,
    });
    const tr = [['4.1×', 'growth in active teams over 12 weeks'], ['92%', 'of teams still active in week 4'], ['0', 'paid ads so far']];
    for (let i = 0; i < 3; i++) {
        T(s, tr[i][0], { x: 6.6, y: 1.35 + i * 1.15, w: 2.8, h: 0.6, fontSize: 32, bold: true, color: C.accent1 });
        T(s, tr[i][1], { x: 6.6, y: 1.92 + i * 1.15, w: 2.8, h: 0.45, fontSize: 13 });
    }

    // 8. Roadmap
    s = add('Content', 'Business');
    s.addText('Roadmap for the next 12 months', { placeholder: 'title' });
    s.addShape(pres.shapes.LINE, { x: 0.9, y: 2.25, w: 8.2, h: 0, line: { color: C.accent6, width: 2 } });
    const rm = [['Q1', 'Public launch', 'Self-serve sign-up and the free Starter plan.'], ['Q2', 'Integrations', 'Slack and Teams handoffs between shifts.'], ['Q3', 'Business plan', 'SSO, admin roles and usage reports.'], ['Q4', 'Mobile apps', 'Book and swap slots from Android and iPhone.']];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + i * 2.25;
        circle(s, x + 0.25, 2.07, 0.36, i === 0 ? C.accent1 : C.text2, { objectName: rm[i][0] + ' marker' });
        T(s, rm[i][0], { x, y: 1.45, w: 1.9, h: 0.4, fontSize: 18, bold: true, color: i === 0 ? C.accent1 : C.text2 });
        await iconDot(s, FaFlagCheckered, x, 2.75, 0.5, C.background2, X.dk2, rm[i][1]);
        T(s, rm[i][1], { x, y: 3.4, w: 2.0, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
        T(s, rm[i][2], { x, y: 3.8, w: 2.0, h: 0.9, fontSize: 14 });
    }

    // 9. The ask
    s = add('Content', 'Business');
    s.addText('The ask', { placeholder: 'title' });
    T(s, '$750K', { x: 0.6, y: 1.5, w: 4.2, h: 1.1, fontSize: 66, bold: true, color: C.text2 });
    T(s, 'Seed round to reach 1,000 paying teams in 18 months', { x: 0.6, y: 2.65, w: 3.9, h: 0.8, fontSize: 18 });
    T(s, 'Illustrative figures for a sample deck', { x: 0.6, y: 4.65, w: 3.9, h: 0.3, fontSize: 10, italic: true, color: C.accent5 });
    s.addChart(pres.charts.DOUGHNUT, [{ name: 'Use of funds', labels: ['Product', 'Growth', 'Operations', 'Buffer'], values: [45, 30, 15, 10] }], {
        x: 4.9, y: 1.2, w: 4.5, h: 3.7, holeSize: 58, chartColors: [X.dk2, X.accent1, X.accent3, X.accent5],
        showTitle: true, title: 'Use of funds', titleFontSize: 13, titleColor: X.dk1, titleFontFace: '+mn-lt',
        showLegend: true, legendPos: 'r', legendFontSize: 12, legendColor: X.dk1, legendFontFace: '+mn-lt',
        showValue: false, showPercent: true, dataLabelColor: 'FFFFFF', dataLabelFontSize: 11, dataLabelFontFace: '+mn-lt',
    });

    // 10. Closing
    pres.addSection({ title: 'Close' });
    s = add('Closing', 'Close');
    s.addText('Let’s make every time zone feel local', { placeholder: 'title' });
    T(s, 'hello@tandem.example', { x: 0.6, y: 2.45, w: 6, h: 0.45, fontSize: 18, color: C.accent2 });
    T(s, 'Tandem is a fictional company. This deck is a design sample by Paulo Creative Studio.', { x: 0.6, y: 3.0, w: 7.5, h: 0.6, fontSize: 14, color: C.background2 });

    await d.save(process.argv[2] || 'Tandem_Seed_Pitch_Deck.pptx');
})().catch(e => { console.error(e); process.exit(1); });
