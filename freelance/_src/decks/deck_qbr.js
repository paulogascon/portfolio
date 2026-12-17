const { makeDeck } = require('./lib');
const { FaTruckFast, FaBoxesStacked, FaRegClock, FaCoins, FaShieldHalved, FaTrophy, FaEye, FaHandPointRight, FaCircleCheck, FaCircleXmark, FaRoute, FaWarehouse, FaGasPump, FaArrowTrendUp, FaArrowTrendDown } = require('react-icons/fa6');

const THEME = {
    name: 'Harbor and Pine',
    headFontFace: 'Arial', bodyFontFace: 'Arial',
    colors: {
        dk1: '1F2A36', lt1: 'FFFFFF', dk2: '1A2633', lt2: 'EEF2F5',
        accent1: '17A398', accent2: 'F4A259', accent3: 'E05D5D', accent4: '3E7CB1', accent5: '8795A6', accent6: 'D5DDE5',
        hlink: '17A398', folHlink: '8795A6',
    },
};
const X = THEME.colors;
const chartText = { titleFontSize: 13, titleColor: X.dk1, titleFontFace: '+mn-lt', catAxisLabelColor: X.accent5, valAxisLabelColor: X.accent5, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt' };

(async () => {
    const d = makeDeck(THEME, { title: 'Harbor and Pine Logistics: Q3 operations review (sample)', subject: 'Sample quarterly business review for a fictional company', footer: 'Harbor and Pine Logistics · Sample QBR, fictional company, illustrative data' });
    const { pres, C, T, card, circle, iconDot, add } = d;

    // 1. Title
    pres.addSection({ title: 'Summary' });
    let s = add('Title', 'Summary');
    s.addText('Q3 OPERATIONS REVIEW · SAMPLE QBR', { placeholder: 'kicker' });
    s.addText([{ text: 'Harbor and Pine', options: { fontSize: 36, breakLine: true } }, { text: 'Logistics', options: { fontSize: 36 } }], { placeholder: 'title' });
    s.addText('July to September · for the leadership team', { placeholder: 'sub' });
    // Route motif: four stops joined by a dashed path, ending at the truck
    const stops = [[6.95, 3.65], [7.7, 2.85], [8.45, 2.05]];
    for (let i = 0; i < stops.length; i++) {
        const [x, y] = stops[i];
        const nx = i < stops.length - 1 ? stops[i + 1] : [9.05, 1.35];
        s.addShape(pres.shapes.LINE, { x: x + 0.15, y: nx[1] + 0.15, w: nx[0] - x, h: y - nx[1], flipV: true, line: { color: C.accent6, width: 1.5, dashType: 'dash', transparency: 30 }, objectName: 'route ' + (i + 1) });
    }
    for (const [x, y] of stops) circle(s, x, y, 0.3, C.accent1, { objectName: 'stop' });
    await iconDot(s, FaTruckFast, 8.75, 0.95, 0.85, C.accent2, X.dk2, 'truck');
    s.addNotes('Sample quarterly business review for a fictional logistics company. All figures are illustrative.');

    // 2. Executive summary
    s = add('Content', 'Summary');
    s.addText('Executive summary', { placeholder: 'title' });
    card(s, 0.6, 1.3, 3.9, 3.45, { fill: { color: C.text2 }, objectName: 'headline card' });
    T(s, 'On-time delivery reached 94%, above the 92% target for the first time.', { x: 0.9, y: 1.6, w: 3.3, h: 1.9, fontSize: 22, bold: true, color: C.background1 });
    T(s, 'Illustrative figures for a sample deck', { x: 0.9, y: 4.15, w: 3.3, h: 0.35, fontSize: 11, italic: true, color: C.accent6 });
    const ex = [[FaTrophy, C.accent1, 'Win', 'Route planning cut late deliveries in the North region by a third.'], [FaEye, C.accent2, 'Watch', 'Fuel is now 38% of cost. Prices rose again in September.'], [FaHandPointRight, C.accent4, 'Ask', 'Approve two more cold-chain vans before the holiday peak.']];
    for (let i = 0; i < 3; i++) {
        const y = 1.35 + i * 1.15;
        await iconDot(s, ex[i][0], 4.9, y, 0.65, ex[i][1], 'FFFFFF', ex[i][2]);
        T(s, ex[i][2], { x: 5.75, y: y - 0.02, w: 3.6, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
        T(s, ex[i][3], { x: 5.75, y: y + 0.33, w: 3.65, h: 0.65, fontSize: 14 });
    }

    // 3. KPI tiles
    s = add('Content', 'Summary');
    s.addText('Four numbers that tell the quarter', { placeholder: 'title' });
    const kpi = [[FaRegClock, 'On-time delivery', '94%', '+3 pts vs Q2', FaArrowTrendUp], [FaBoxesStacked, 'Orders shipped', '18.2K', '+12% vs Q2', FaArrowTrendUp], [FaCoins, 'Cost per order', '$4.10', '−6% vs Q2', FaArrowTrendDown], [FaShieldHalved, 'Damage rate', '0.8%', '−0.3 pts vs Q2', FaArrowTrendDown]];
    for (let i = 0; i < 4; i++) {
        const x = 0.6 + i * 2.25;
        card(s, x, 1.35, 2.05, 3.0, { objectName: kpi[i][1] + ' tile' });
        await iconDot(s, kpi[i][0], x + 0.25, 1.6, 0.6, C.text2, X.accent1, kpi[i][1]);
        T(s, kpi[i][2], { x: x + 0.25, y: 2.4, w: 1.7, h: 0.8, fontSize: 36, bold: true, color: C.text2 });
        T(s, kpi[i][1], { x: x + 0.25, y: 3.2, w: 1.7, h: 0.35, fontSize: 14, bold: true });
        s.addImage({ data: await require('./lib').iconPng(kpi[i][4], X.accent1), x: x + 0.25, y: 3.72, w: 0.22, h: 0.22, altText: 'better than Q2' });
        T(s, kpi[i][3], { x: x + 0.55, y: 3.66, w: 1.4, h: 0.35, fontSize: 12, bold: true, color: C.accent1, valign: 'middle' });
    }
    T(s, 'All four moved in the right direction. Illustrative figures for a sample deck.', { x: 0.6, y: 4.55, w: 8.8, h: 0.35, fontSize: 12, italic: true, color: C.accent5 });

    // 4. On-time trend
    pres.addSection({ title: 'Performance' });
    s = add('Content', 'Performance');
    s.addText('On-time delivery passed target in August', { placeholder: 'title' });
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
    s.addChart(pres.charts.LINE, [
        { name: 'On-time %', labels: months, values: [86, 87, 87, 89, 90, 91, 91, 93, 94] },
        { name: 'Target', labels: months, values: [92, 92, 92, 92, 92, 92, 92, 92, 92] },
    ], Object.assign({
        x: 0.6, y: 1.3, w: 5.7, h: 3.55, chartColors: [X.accent1, X.accent2], lineSize: 3, lineDataSymbol: 'circle', lineDataSymbolSize: 6,
        showTitle: true, title: 'On-time delivery, % of orders (illustrative)', valAxisMinVal: 80, valAxisMaxVal: 100, valAxisMajorUnit: 5,
        showLegend: true, legendPos: 'b', legendFontSize: 11, legendColor: X.dk1, legendFontFace: '+mn-lt',
        valGridLine: { color: 'E1E6EC', size: 0.75 }, catGridLine: { style: 'none' }, showValue: false,
    }, chartText));
    const ot = [['94%', 'in September, up from 86% in January'], ['2 months', 'in a row above the 92% target'], ['North', 'region improved most after route planning']];
    for (let i = 0; i < 3; i++) {
        T(s, ot[i][0], { x: 6.7, y: 1.4 + i * 1.1, w: 2.7, h: 0.55, fontSize: 28, bold: true, color: C.accent1 });
        T(s, ot[i][1], { x: 6.7, y: 1.95 + i * 1.1, w: 2.7, h: 0.45, fontSize: 13 });
    }

    // 5. Regions
    s = add('Content', 'Performance');
    s.addText('Every region grew, the South grew fastest', { placeholder: 'title' });
    s.addChart(pres.charts.BAR, [
        { name: 'Q2', labels: ['North', 'Central', 'South', 'Islands'], values: [4.6, 5.1, 3.2, 3.3] },
        { name: 'Q3', labels: ['North', 'Central', 'South', 'Islands'], values: [5.0, 5.4, 4.2, 3.6] },
    ], Object.assign({
        x: 0.6, y: 1.3, w: 5.7, h: 3.55, barDir: 'col', barGapWidthPct: 60, chartColors: [X.accent6, X.dk2],
        showTitle: true, title: 'Orders shipped by region, thousands (illustrative)',
        showLegend: true, legendPos: 'b', legendFontSize: 11, legendColor: X.dk1, legendFontFace: '+mn-lt',
        valGridLine: { color: 'E1E6EC', size: 0.75 }, catGridLine: { style: 'none' }, valAxisHidden: true,
        showValue: true, dataLabelPosition: 'outEnd', dataLabelColor: X.dk1, dataLabelFontSize: 10, dataLabelFontFace: '+mn-lt', dataLabelFormatCode: '0.0',
    }, chartText));
    card(s, 6.7, 1.4, 2.7, 3.35, { objectName: 'south callout' });
    await iconDot(s, FaRoute, 6.95, 1.65, 0.6, C.accent1, 'FFFFFF', 'route');
    T(s, '+31%', { x: 6.95, y: 2.4, w: 2.3, h: 0.7, fontSize: 36, bold: true, color: C.text2 });
    T(s, 'South region orders, after the new hub opened in July.', { x: 6.95, y: 3.15, w: 2.25, h: 1.2, fontSize: 14 });

    // 6. Cost mix
    s = add('Content', 'Performance');
    s.addText('Where each delivery dollar goes', { placeholder: 'title' });
    s.addChart(pres.charts.DOUGHNUT, [{ name: 'Cost mix', labels: ['Fuel', 'Drivers and staff', 'Warehousing', 'Other'], values: [38, 34, 16, 12] }], {
        x: 0.6, y: 1.25, w: 4.6, h: 3.6, holeSize: 58, chartColors: [X.accent2, X.dk2, X.accent1, X.accent5],
        showTitle: true, title: 'Q3 cost mix (illustrative)', titleFontSize: 13, titleColor: X.dk1, titleFontFace: '+mn-lt',
        showLegend: true, legendPos: 'r', legendFontSize: 11, legendColor: X.dk1, legendFontFace: '+mn-lt',
        showValue: false, showPercent: true, dataLabelColor: 'FFFFFF', dataLabelFontSize: 11, dataLabelFontFace: '+mn-lt',
    });
    const cm = [[FaGasPump, C.accent2, 'Fuel is the swing cost', 'Up 4 pts since Q2. A 10% price rise adds about $0.16 per order.'], [FaWarehouse, C.accent1, 'Warehousing got cheaper', 'Shared racks in the South hub cut storage cost per order by 9%.']];
    for (let i = 0; i < 2; i++) {
        const y = 1.45 + i * 1.6;
        await iconDot(s, cm[i][0], 5.6, y, 0.6, cm[i][1], 'FFFFFF', cm[i][2]);
        T(s, cm[i][2], { x: 6.4, y: y, w: 3.0, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
        T(s, cm[i][3], { x: 6.4, y: y + 0.38, w: 3.0, h: 0.9, fontSize: 14 });
    }

    // 7. Worked / did not
    pres.addSection({ title: 'Lessons and risks' });
    s = add('Content', 'Lessons and risks');
    s.addText('What worked and what did not', { placeholder: 'title' });
    const cols = [['Worked', FaCircleCheck, C.accent1, X.accent1, ['Daily route planning before 7 AM', 'Text alerts to customers 30 min out', 'Shared racks at the South hub']], ['Did not work', FaCircleXmark, C.accent3, X.accent3, ['Weekend shifts without a lead', 'Paper proof-of-delivery in the Islands', 'One-size van for cold goods']]];
    for (let i = 0; i < 2; i++) {
        const x = 0.6 + i * 4.5;
        card(s, x, 1.3, 4.3, 3.45, { objectName: cols[i][0] + ' card' });
        T(s, cols[i][0], { x: x + 0.3, y: 1.5, w: 3.7, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
        for (let j = 0; j < 3; j++) {
            const y = 2.15 + j * 0.8;
            s.addImage({ data: await require('./lib').iconPng(cols[i][1], cols[i][3]), x: x + 0.3, y: y + 0.05, w: 0.32, h: 0.32, altText: cols[i][0] });
            T(s, cols[i][4][j], { x: x + 0.8, y, w: 3.25, h: 0.6, fontSize: 15 });
        }
    }

    // 8. Risks table
    s = add('Content', 'Lessons and risks');
    s.addText('Risks for Q4 and how we cover them', { placeholder: 'title' });
    const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 14 } });
    const cell = (t, o = {}) => ({ text: t, options: Object.assign({ fontSize: 14, color: C.text1 }, o) });
    const lvl = (t) => cell(t, { bold: true, color: t === 'High' ? C.accent3 : C.accent2 });
    s.addTable([
        [hdr('Risk'), hdr('Impact'), hdr('Owner'), hdr('Plan')],
        [cell('Holiday volume spike'), lvl('High'), cell('Ops lead'), cell('Book 6 extra drivers by Nov 1')],
        [cell('Fuel price rises'), lvl('High'), cell('Finance'), cell('Lock a fuel card rate for Q4')],
        [cell('Cold-chain capacity'), lvl('Medium'), cell('Fleet lead'), cell('Two more cold vans (decision today)')],
        [cell('Typhoon season delays'), lvl('Medium'), cell('Dispatch'), cell('Backup routes and customer alerts')],
    ], { x: 0.6, y: 1.35, w: 8.8, colW: [2.5, 1.2, 1.5, 3.6], rowH: 0.6, border: { type: 'solid', pt: 0.75, color: X.lt2 }, fill: { color: C.background1 }, valign: 'middle', margin: [0, 0.12, 0, 0.12], objectName: 'risk table' });

    // 9. Q4 priorities
    pres.addSection({ title: 'Next quarter' });
    s = add('Content', 'Next quarter');
    s.addText('Three priorities for Q4', { placeholder: 'title' });
    const pr = [['October', 'Hire for the peak', 'Six drivers and one weekend lead, trained before November.'], ['November', 'Go paperless', 'Phone proof-of-delivery in every region, Islands first.'], ['December', 'Hold 94% on time', 'Keep daily route planning through the holiday peak.']];
    for (let i = 0; i < 3; i++) {
        const x = 0.6 + i * 3.0;
        card(s, x, 1.35, 2.8, 3.3, { objectName: pr[i][1] + ' card' });
        circle(s, x + 0.3, 1.6, 0.55, C.text2, { objectName: 'priority ' + (i + 1) });
        T(s, String(i + 1), { x: x + 0.3, y: 1.6, w: 0.55, h: 0.55, fontSize: 20, bold: true, color: C.background1, align: 'center', valign: 'middle' });
        T(s, pr[i][0].toUpperCase(), { x: x + 1.0, y: 1.6, w: 1.6, h: 0.55, fontSize: 12, bold: true, color: C.accent1, valign: 'middle', charSpacing: 2 });
        T(s, pr[i][1], { x: x + 0.3, y: 2.4, w: 2.3, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
        T(s, pr[i][2], { x: x + 0.3, y: 2.95, w: 2.25, h: 1.4, fontSize: 14 });
    }

    // 10. Decisions
    s = add('Closing', 'Next quarter');
    s.addText('Two decisions we need today', { placeholder: 'title' });
    const dc = ['Approve two more cold-chain vans for the holiday peak', 'Approve a fixed fuel card rate for October to December'];
    for (let i = 0; i < 2; i++) {
        circle(s, 0.6, 2.55 + i * 0.75, 0.45, C.accent1, { objectName: 'decision ' + (i + 1) });
        T(s, String(i + 1), { x: 0.6, y: 2.55 + i * 0.75, w: 0.45, h: 0.45, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle' });
        T(s, dc[i], { x: 1.3, y: 2.55 + i * 0.75, w: 7.8, h: 0.45, fontSize: 18, color: C.background1, valign: 'middle' });
    }
    T(s, 'Harbor and Pine Logistics is a fictional company. All figures are illustrative. Design sample by Paulo Creative Studio.', { x: 0.6, y: 4.25, w: 8.6, h: 0.4, fontSize: 12, color: C.background2 });

    await d.save(process.argv[2]);
})().catch(e => { console.error(e); process.exit(1); });
