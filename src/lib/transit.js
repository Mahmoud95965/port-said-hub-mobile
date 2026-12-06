"use strict";
// Transit network — ported verbatim from the website:
// - src/lib/transit.ts (types, fetchTransitData, BFS planner, instruction text)
// - src/lib/constants.ts (TRANSPORT_NET, TRANSPORT_BAN, TRANSPORT_NOTE,
//   ALL_STOPS, CURATED_TRIPS, FALLBACK_LINE_DETAILS, HOME_STOP)
// - src/components/TransportView.tsx (STOP_COORDINATES, PORT_SAID_TRANSIT_HUBS)
//
// Data flow (same as the website): the app fetches the LIVE network from
// GET {SITE_URL}/api/transit (Supabase transit_* tables) and falls back to
// these in-code constants when the API is unreachable. Never invent stops,
// routes, times or fares — everything here is Mahmoud's own data.
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRANSIT_HUBS = exports.FALLBACK_LINE_DETAILS = exports.CURATED_TRIPS = exports.STOP_COORDINATES = exports.ALL_STOPS = exports.TRANSPORT_NOTE = exports.TRANSPORT_BAN = exports.TRANSPORT_NET = exports.PORT_SAID_CENTER = exports.HOME_STOP = void 0;
exports.fetchTransitData = fetchTransitData;
exports.stopDisplayName = stopDisplayName;
exports.buildTripText = buildTripText;
exports.buildRouteText = buildRouteText;
exports.networkFromData = networkFromData;
exports.fallbackNetwork = fallbackNetwork;
exports.planRouteFromNet = planRouteFromNet;
exports.distanceKm = distanceKm;
exports.nearestStop = nearestStop;
exports.linePathCoords = linePathCoords;
exports.routePathCoords = routePathCoords;
const site_1 = require("./site");
exports.HOME_STOP = 'المعدية / السكن الجامعي';
/** Port Said centre — initial map region. */
exports.PORT_SAID_CENTER = { latitude: 31.26, longitude: 32.29 };
exports.TRANSPORT_NET = {
    // معهد الحاسب الآلي merged into كلية التكنولوجيا والحقوق (same place — Mahmoud, 25 Nov 2026).
    'الأمين': ['المعدية / السكن الجامعي', 'قصر الثقافة', 'كلية التكنولوجيا والحقوق', 'بنك الإسكان', 'السلام', 'قسم الضواحي', 'الحريتين', 'شارع التلاتيني', 'المنشية'],
    'الزهور': ['قصر الثقافة', 'كلية الطب والعلاج الطبيعي', 'كلية الصيدلة', 'شارع النصر', 'الزهور', 'عمر بن عبد العزيز'],
    'الـ 5000': ['المعدية / السكن الجامعي', 'كلية التربية النوعية', 'الإفرنج', 'حي العرب', 'حي المناخ', 'التعاونيات', 'منطقة الـ 5000'],
    'السلام': ['حي العرب', 'شارع أسوان', 'فاطمة الزهراء', 'نفيسة'],
    'أسوان': ['كلية الطب والعلاج الطبيعي', 'قصر الثقافة', 'شارع أسوان'],
};
exports.TRANSPORT_BAN = {
    'الزهور|كلية الطب والعلاج الطبيعي>قصر الثقافة': 1,
    'أسوان|قصر الثقافة>كلية الطب والعلاج الطبيعي': 1,
};
exports.TRANSPORT_NOTE = {
    'الزهور|كلية الطب والعلاج الطبيعي': 'انزل عند عجوة جنب الكلية على طول',
    'الـ 5000|كلية التربية النوعية': 'انزل قدام الكلية بالظبط',
    // Merged note (معهد الحاسب الآلي is the same place as كلية التكنولوجيا): the
    // old 'للصيدلة: انزل هنا وامشي لحد الكلية' note now lives on this stop too.
    'الأمين|كلية التكنولوجيا والحقوق': 'انزل قدام الكلية — ولو رايح صيدلة: انزل هنا وامشي لحد الكلية',
};
exports.ALL_STOPS = (() => {
    const seen = {};
    const res = [];
    Object.values(exports.TRANSPORT_NET).forEach((list) => {
        list.forEach((s) => {
            if (!seen[s]) {
                seen[s] = true;
                res.push(s);
            }
        });
    });
    return res;
})();
// الإحداثيات الجغرافية الموثقة لمحطات ومواقف شبكة السرفيس في بورسعيد
// (same values as the live /api/transit stops — kept here as the offline
// fallback so stop pins and "nearest stop" keep working without network).
exports.STOP_COORDINATES = {
    'المعدية / السكن الجامعي': { lat: 31.2447, lon: 32.3202, district: 'بورفؤاد' },
    'قصر الثقافة': { lat: 31.2575, lon: 32.2930, district: 'حي المناخ' },
    // معهد الحاسب الآلي merged into كلية التكنولوجيا والحقوق (same place — Mahmoud, 25 Nov 2026).
    'كلية التكنولوجيا والحقوق': { lat: 31.2384, lon: 32.2825, district: 'حي الضواحي' },
    'بنك الإسكان': { lat: 31.2395, lon: 32.2840, district: 'حي الضواحي' },
    'السلام': { lat: 31.2562, lon: 32.2890, district: 'حي المناخ' },
    'قسم الضواحي': { lat: 31.2380, lon: 32.2820, district: 'حي الضواحي' },
    'الحريتين': { lat: 31.2520, lon: 32.2880, district: 'حي المناخ' },
    'شارع التلاتيني': { lat: 31.2582, lon: 32.2905, district: 'حي العرب' },
    'المنشية': { lat: 31.2607, lon: 32.2980, district: 'حي العرب' },
    'كلية الطب والعلاج الطبيعي': { lat: 31.2465, lon: 32.2745, district: 'حي الزهور' },
    'كلية الصيدلة': { lat: 31.2460, lon: 32.2740, district: 'حي الزهور' },
    'شارع النصر': { lat: 31.2590, lon: 32.2915, district: 'حي المناخ' },
    'الزهور': { lat: 31.2460, lon: 32.2740, district: 'حي الزهور' },
    'عمر بن عبد العزيز': { lat: 31.2420, lon: 32.2720, district: 'حي الزهور' },
    'كلية التربية النوعية': { lat: 31.2640, lon: 32.3025, district: 'حي الشرق' },
    'الإفرنج': { lat: 31.2640, lon: 32.3025, district: 'حي الشرق' },
    'حي العرب': { lat: 31.2580, lon: 32.2960, district: 'حي العرب' },
    'حي المناخ': { lat: 31.2550, lon: 32.2850, district: 'حي المناخ' },
    'التعاونيات': { lat: 31.2480, lon: 32.2810, district: 'حي الزهور' },
    'منطقة الـ 5000': { lat: 31.2430, lon: 32.2790, district: 'حي الزهور' },
    'شارع أسوان': { lat: 31.2540, lon: 32.2870, district: 'حي العرب' },
    'فاطمة الزهراء': { lat: 31.2360, lon: 32.2780, district: 'حي الضواحي' },
    'نفيسة': { lat: 31.2330, lon: 32.2750, district: 'حي الضواحي' },
};
// Curated trips (رحلات جاهزة) — the same 7 trips seeded by
// migrations/10_transit_network_2026-11-25.sql, kept here as the fallback
// when /api/transit is unreachable. Trips are DATA: add a new trip with an
// INSERT into transit_trips (or edit this list as a stop-gap) — no code change.
// صيدلة has two routes and both are unconfirmed (needs confirmation from
// someone in pharmacy) — they show with a "لسه محتاجة تأكيد" badge.
exports.CURATED_TRIPS = [
    {
        id: 'housing-to-medicine',
        from: 'المعدية / السكن الجامعي',
        to: 'كلية الطب والعلاج الطبيعي',
        title: 'السكن الجامعي ← كلية الطب والعلاج الطبيعي (ومستشفى الجامعة)',
        legs: [
            { line: 'الأمين', from: 'المعدية / السكن الجامعي', to: 'قصر الثقافة' },
            { line: 'الزهور', from: 'قصر الثقافة', to: 'كلية الطب والعلاج الطبيعي', alight_text: 'عجوة جنب الكلية' },
        ],
        is_confirmed: true,
    },
    {
        id: 'medicine-to-housing',
        from: 'كلية الطب والعلاج الطبيعي',
        to: 'المعدية / السكن الجامعي',
        title: 'كلية الطب والعلاج الطبيعي ← السكن الجامعي',
        legs: [
            { line: 'أسوان', from: 'كلية الطب والعلاج الطبيعي', to: 'قصر الثقافة' },
            { line: 'الأمين', from: 'قصر الثقافة', to: 'المعدية / السكن الجامعي' },
        ],
        is_confirmed: true,
    },
    {
        id: 'housing-to-tech',
        from: 'المعدية / السكن الجامعي',
        to: 'كلية التكنولوجيا والحقوق',
        title: 'السكن الجامعي ← كلية التكنولوجيا والحقوق',
        legs: [
            { line: 'الأمين', from: 'المعدية / السكن الجامعي', to: 'كلية التكنولوجيا والحقوق', alight_text: 'قدام الكلية' },
        ],
        is_confirmed: true,
    },
    {
        id: 'tech-to-housing',
        from: 'كلية التكنولوجيا والحقوق',
        to: 'المعدية / السكن الجامعي',
        title: 'كلية التكنولوجيا والحقوق ← السكن الجامعي',
        legs: [
            { line: 'الأمين', from: 'كلية التكنولوجيا والحقوق', to: 'المعدية / السكن الجامعي', alight_text: 'المعدية' },
        ],
        is_confirmed: true,
    },
    {
        id: 'housing-to-specific',
        from: 'المعدية / السكن الجامعي',
        to: 'كلية التربية النوعية',
        title: 'السكن الجامعي ← كلية التربية النوعية',
        legs: [
            { line: 'الـ 5000', from: 'المعدية / السكن الجامعي', to: 'كلية التربية النوعية', alight_text: 'قدام الكلية بالظبط' },
        ],
        is_confirmed: true,
    },
    {
        id: 'housing-to-pharmacy-a',
        from: 'المعدية / السكن الجامعي',
        to: 'كلية الصيدلة',
        title: 'السكن الجامعي ← كلية الصيدلة (الطريق الأول)',
        legs: [
            { line: 'الأمين', from: 'المعدية / السكن الجامعي', to: 'قصر الثقافة' },
            { line: 'الزهور', from: 'قصر الثقافة', to: 'كلية الصيدلة' },
        ],
        is_confirmed: false,
    },
    {
        id: 'housing-to-pharmacy-b',
        from: 'المعدية / السكن الجامعي',
        to: 'كلية الصيدلة',
        title: 'السكن الجامعي ← كلية الصيدلة (الطريق الثاني — مشي)',
        legs: [
            { line: 'الأمين', from: 'المعدية / السكن الجامعي', to: 'كلية التكنولوجيا والحقوق', alight_text: 'قدام كلية التكنولوجيا' },
            { line: null, from: 'كلية التكنولوجيا والحقوق', to: 'كلية الصيدلة', note: 'تتمشى من كلية التكنولوجيا لصيدلة' },
        ],
        is_confirmed: false,
    },
];
// Line details shown under a computed route when that line is used — the
// same data seeded in transit_lines, kept here for the offline fallback.
exports.FALLBACK_LINE_DETAILS = {
    'الزهور': { notes: 'نقطة تجمع الخط: شارع النصر عند مطعم سرحان.' },
    'الـ 5000': {
        outbound_path: 'منطقة الـ 5000 ← شارع النصر ← شارع عبد الهادي الحديدي ← شارع الثلاثيني بطوله ← ميدان المنشية',
        return_path: 'ميدان المنشية ← شارع رمسيس ← أوجينا ← شارع ممفيس ← شارع 23 يوليو بطوله ← شارع عبد الهادي الحديدي ← منطقة الـ 5000',
    },
};
// المراكز والمحطات الرئيسية لوسائل المواصلات المعتمدة في بورسعيد
// (ported verbatim from TransportView.tsx PORT_SAID_TRANSIT_HUBS).
exports.TRANSIT_HUBS = [
    {
        id: 'hub-ferry',
        name: 'معدية بورسعيد – بورفؤاد (مرسى المعديات)',
        category: 'معدية مائية عبر قناة السويس',
        iconType: 'ferry',
        area: 'بورفؤاد / حي الشرق',
        desc: 'الرابط الملاحي المباشر بين قارتي إفريقيا وآسيا ومدينتي بورسعيد وبورفؤاد عبر المجرى الملاحي لقناة السويس. رحلة بحرية ممتعة ومجانية للمشاة والأفراد.',
        lat: 31.244709,
        lon: 32.320168,
        schedule: 'تعمل على مدار 24 ساعة يوميًا (رحلة كل 10 إلى 15 دقيقة)',
        cost: 'مجاني تماماً للمشاة والأفراد',
        badge: 'شريان العبور المائي',
        maps_url: 'https://www.google.com/maps/search/?api=1&query=%D9%85%D8%B9%D8%AF%D9%8A%D8%A9%20%D8%A8%D9%88%D8%B1%D8%B3%D8%B9%D9%8A%D8%AF%20%E2%80%93%20%D8%A8%D9%88%D8%B1%D9%81%D8%A4%D8%A7%D8%AF',
    },
    {
        id: 'hub-landport',
        name: 'ميناء بورسعيد البري الجديد (مجمع المواقف)',
        category: 'مجمع حافلات السفر والميكروباص',
        iconType: 'bus',
        area: 'حي الضواحي',
        desc: 'المجمع الحضاري الرئيسي لجميع حافلات النقل بين المحافظات (سوبرجيت، جو باص، شرق الدلتا) وسيارات الميكروباص إلى القاهرة، الإسكندرية، الإسماعيلية، دمياط، والمنصورة.',
        lat: 31.2345,
        lon: 32.2760,
        schedule: 'رحلات مستمرة للمحافظات على مدار 24 ساعة',
        cost: 'وفق التعريفة الرسمية المعتمدة لكل خط سفر',
        badge: 'بوابة المحافظات بالمدخل الجنوبي',
        maps_url: 'https://www.google.com/maps/search/?api=1&query=%D9%85%D9%8A%D9%86%D8%A7%D8%A1%20%D8%A8%D9%88%D8%B1%D8%B3%D8%B9%D9%8A%D8%AF%20%D8%A7%D9%84%D8%A8%D8%B1%D9%8A%20%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF',
    },
    {
        id: 'hub-railway',
        name: 'محطة قطار بورسعيد (السكة الحديد)',
        category: 'قطارات سكك حديد مصر',
        iconType: 'train',
        area: 'حي الشرق',
        desc: 'المحطة التاريخية لقطارات السكة الحديد في شارع الشهيد عاطف السادات، تنطلق منها قطارات الركاب والدرجات المكيفة والروسية إلى الإسماعيلية، الزقازيق، القاهرة، والإسكندرية.',
        lat: 31.2589,
        lon: 32.2995,
        schedule: 'مواعيد منتظمة ومجدولة وفق هيئة سكك حديد مصر',
        cost: 'وفق أسعار تذاكر سكك حديد مصر الرسمية',
        badge: 'محطة السكة الحديد بقلب المدينة',
        maps_url: 'https://www.google.com/maps/search/?api=1&query=%D9%85%D8%AD%D8%B7%D8%A9%20%D9%82%D8%B7%D8%A7%D8%B1%20%D8%A8%D9%88%D8%B1%D8%B3%D8%B9%D9%8A%D8%AF',
    },
    {
        id: 'hub-taxi',
        name: 'تاكسي بورسعيد الأبيض والأزرق',
        category: 'سيارات أجرة مخصوصة داخل المدينة',
        iconType: 'car',
        area: 'جميع أحياء بورسعيد وبورفؤاد',
        desc: 'سيارات التاكسي باللونين الأبيض والأزرق المميزين لمحافظة بورسعيد. وسيلة الانتقال السريع من الباب إلى الباب مع سهولة العثور عليها في كافة الشوارع والميادين الرئيسية.',
        lat: 31.2612,
        lon: 32.3019,
        schedule: 'متوفر على مدار 24 ساعة في كافة الشوارع والميادين',
        cost: 'وفق التعريفة الداخلية المحددة من محافظة بورسعيد',
        badge: 'وسيلة التنقل السريع بالمدينة',
        maps_url: 'https://www.google.com/maps/search/?api=1&query=%D8%A8%D9%88%D8%B1%D8%B3%D8%B9%D9%8A%D8%AF',
    },
];
/** Live network from the website's own API (same endpoint TransportView uses). */
async function fetchTransitData() {
    try {
        const res = await fetch(`${site_1.SITE_URL}/api/transit`);
        if (!res.ok)
            return null;
        const json = (await res.json());
        if (!json || json.ok !== true)
            return null;
        return {
            stops: json.stops ?? [],
            lines: json.lines ?? [],
            bans: json.bans ?? [],
            trips: json.trips ?? [],
        };
    }
    catch {
        return null;
    }
}
/** Display name for a stop in an instruction ("من المعدية" uses the short name). */
function stopDisplayName(name, stopsByName) {
    const s = stopsByName[name];
    return (s && s.short_name) || name;
}
/**
 * Render a trip's legs as one instruction line, exactly in Mahmoud's format:
 * "اركب خط الأمين من المعدية وانزل عند قصر الثقافة، بعدها اركب خط الزهور وانزل عند عجوة جنب الكلية".
 * The boarding point is shown only on the first leg (a later leg boards where
 * the previous one dropped you off). A custom alight_text is a bare phrase:
 * "عند " is added unless it already starts with "قدام" or "عند"
 * ("وانزل قدام الكلية", not "وانزل عند قدام الكلية").
 * A walking leg (line === null) renders from its note.
 */
function buildTripText(legs, stopsByName) {
    return legs
        .map((leg, i) => {
        const prefix = i === 0 ? '' : 'بعدها ';
        if (!leg.line) {
            return prefix + (leg.note || `تتمشى من ${leg.from} إلى ${leg.to}`);
        }
        const alight = alightPhrase(leg.alight_text, leg.to, stopsByName);
        if (i === 0) {
            const board = leg.board_text || stopDisplayName(leg.from, stopsByName);
            return `${prefix}اركب خط ${leg.line} من ${board} وانزل ${alight}`;
        }
        return `${prefix}اركب خط ${leg.line} وانزل ${alight}`;
    })
        .join('، ');
}
function alightPhrase(alightText, toStop, stopsByName) {
    if (!alightText)
        return `عند ${stopDisplayName(toStop, stopsByName)}`;
    if (alightText.startsWith('قدام') || alightText.startsWith('عند'))
        return alightText;
    return `عند ${alightText}`;
}
/** Same one-line format for a computed (BFS) route: legs are {l, f, t} by name. */
function buildRouteText(legs, stopsByName) {
    return legs
        .map((leg, i) => {
        const prefix = i === 0 ? '' : 'بعدها ';
        const alight = `عند ${stopDisplayName(leg.t, stopsByName)}`;
        if (i === 0) {
            const board = stopDisplayName(leg.f, stopsByName);
            return `${prefix}اركب خط ${leg.l} من ${board} وانزل ${alight}`;
        }
        return `${prefix}اركب خط ${leg.l} وانزل ${alight}`;
    })
        .join('، ');
}
/** Build the BFS network (line name -> ordered stop names) from DB lines. */
function networkFromData(data) {
    const net = {};
    const linesByName = {};
    data.lines.forEach((line) => {
        linesByName[line.name] = line;
        net[line.name] = [...line.stops]
            .sort((a, b) => a.seq - b.seq)
            .map((s) => s.name);
    });
    const bans = {};
    data.bans.forEach((b) => {
        bans[`${b.line}|${b.from}>${b.to}`] = 1;
    });
    const stopsByName = {};
    data.stops.forEach((s) => {
        stopsByName[s.name] = s;
    });
    return { net, bans, stopsByName, linesByName };
}
/** Offline fallback network from the in-code constants — same shape as the website's. */
function fallbackNetwork() {
    const stopsByName = {};
    Object.entries(exports.STOP_COORDINATES).forEach(([name, c]) => {
        stopsByName[name] = {
            id: name,
            name,
            short_name: null,
            district: c.district,
            lat: c.lat,
            lon: c.lon,
            aliases: [],
            notes: null,
        };
    });
    // Short names the website's instruction text relies on.
    if (stopsByName['المعدية / السكن الجامعي'])
        stopsByName['المعدية / السكن الجامعي'].short_name = 'المعدية';
    if (stopsByName['كلية التكنولوجيا والحقوق'])
        stopsByName['كلية التكنولوجيا والحقوق'].short_name = 'كلية التكنولوجيا';
    if (stopsByName['كلية الطب والعلاج الطبيعي'])
        stopsByName['كلية الطب والعلاج الطبيعي'].short_name = 'كلية الطب';
    const linesByName = {};
    Object.entries(exports.TRANSPORT_NET).forEach(([name, stops]) => {
        const details = exports.FALLBACK_LINE_DETAILS[name] ?? {};
        linesByName[name] = {
            id: name,
            name,
            description: null,
            notes: details.notes ?? null,
            outbound_path: details.outbound_path ?? null,
            return_path: details.return_path ?? null,
            needs_review: false,
            stops: stops.map((s, i) => ({ name: s, seq: i + 1, note: exports.TRANSPORT_NOTE[`${name}|${s}`] ?? null })),
        };
    });
    return { net: exports.TRANSPORT_NET, bans: exports.TRANSPORT_BAN, stopsByName, linesByName };
}
/** BFS over any line network — same algorithm as planRoute in constants.ts. */
function planRouteFromNet(from, to, net, bans) {
    if (from === to)
        return [];
    const q = [{ s: from, path: [], used: {} }];
    const seen = { [from]: true };
    while (q.length > 0) {
        const cur = q.shift();
        for (const line in net) {
            if (cur.used[line] || !net[line].includes(cur.s))
                continue;
            for (let i = 0; i < net[line].length; i++) {
                const dest = net[line][i];
                if (dest === cur.s || bans[`${line}|${cur.s}>${dest}`])
                    continue;
                const np = cur.path.concat([{ l: line, f: cur.s, t: dest }]);
                if (dest === to)
                    return np;
                if (!seen[dest]) {
                    seen[dest] = true;
                    const u = { ...cur.used, [line]: true };
                    q.push({ s: dest, path: np, used: u });
                }
            }
        }
    }
    return null;
}
/**
 * Distance between two points in km (Haversine) — ported from
 * src/lib/geoUtils.ts calculateDistanceKm.
 */
function distanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
}
/** Nearest transit stop to a point (by straight-line distance over live/fallback coords). */
function nearestStop(lat, lon, stopsByName) {
    let best = null;
    Object.values(stopsByName).forEach((s) => {
        const d = distanceKm(lat, lon, s.lat, s.lon);
        if (!best || d < best.distanceKm)
            best = { name: s.name, distanceKm: d };
    });
    return best;
}
/** Ordered stop coordinates for a line (for the map polyline). */
function linePathCoords(lineName, network) {
    const line = network.linesByName[lineName];
    if (!line)
        return [];
    return [...line.stops]
        .sort((a, b) => a.seq - b.seq)
        .map((s) => network.stopsByName[s.name])
        .filter((s) => !!s)
        .map((s) => ({ latitude: s.lat, longitude: s.lon }));
}
/** Stop sequence of a computed route (from → … → to) for the map polyline. */
function routePathCoords(legs, network) {
    const names = [];
    legs.forEach((leg, i) => {
        if (i === 0)
            names.push(leg.f);
        names.push(leg.t);
    });
    return names
        .map((n) => network.stopsByName[n])
        .filter((s) => !!s)
        .map((s) => ({ latitude: s.lat, longitude: s.lon }));
}
