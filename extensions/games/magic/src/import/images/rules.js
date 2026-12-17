// Exact port of layout/rules.py: layout facts from detected lines and visual readings.

const WIDTH = 750;

const TEMPLATES = {
    main: 'magic/M15/Main',
    leveler: 'magic/M15/Main',
    token: 'magic/M15/Token',
    walker: 'magic/M15/Walker',
    saga: 'magic/M15/Saga',
    sagaCreature: 'magic/M15/SagaCreature',
    class: 'magic/M15/Class',
    adventure: 'magic/M15/Adventure'
};

const FACE_SYMBOL_NAME_LEFT = [100, 140];
const INDICATOR_TYPE_LEFT = 83;
const CENTERED = 12;
const WALKER_NAME_BASELINE = 85;
const TOKEN_TYPE_BASELINE = 680;
const TOKEN_NAME_LEFT = 90;
const LOW_TYPE_BASELINE = 880;
const TALL_WALKER_TYPE_BASELINE = 590;
const LEVEL_LABEL_RIGHT = 110;
const LEVEL_LABEL_LEFT = 60;

const FAMILY_LAYOUTS = {
    main: 'main',
    leveler: 'leveler',
    token: 'token',
    walker: 'walker',
    saga: 'saga',
    sagaCreature: 'saga',
    class: 'class',
    adventure: 'adventure'
};

const ROTATED_TEMPLATES = {
    split: 'magic/M15/Split',
    aftermath: 'magic/M15/Aftermath',
    room: 'magic/M15/Room'
};

const SOURCE_TEMPLATES = {
    mse: {
        walker: 'mse/m15-mainframe-planeswalker',
        saga: 'mse/m15-saga',
        sagaCreature: 'mse/m15-saga',
        default: 'mse/m15-altered'
    },
    'card-conjurer': {
        default: 'cc/m15Regular'
    }
};

const FACE_LAYOUTS = {
    day: 'transform',
    night: 'transform',
    modal_front: 'modal',
    modal_back: 'modal'
};

const WATERMARK_TEMPLATES = new Set(['magic/M15/Main']);
const COLORS = ['W', 'U', 'B', 'R', 'G'];

function firstLine(lines) {
    if (!lines?.length) return null;
    let best = lines[0];
    for (let i = 1; i < lines.length; i++)
        if (lines[i].baseline < best.baseline) best = lines[i];
    return best;
}

function isTokenLayout(name, kind) {
    return Boolean(
        name && kind
        && kind.baseline > TOKEN_TYPE_BASELINE
        && name.left > TOKEN_NAME_LEFT
        && Math.abs((name.left + name.right) / 2 - WIDTH / 2) < CENTERED
    );
}

function isLevelerLayout(rulesLines) {
    let count = 0;
    for (const line of rulesLines ?? [])
        if (line.right < LEVEL_LABEL_RIGHT && line.left < LEVEL_LABEL_LEFT) count++;
    return count >= 2;
}

function isWalkerLayout(regions, name) {
    return Boolean(
        regions.loyalty?.length || regions.loyaltyCost?.length
        || (name && name.baseline < WALKER_NAME_BASELINE)
    );
}

function isAdventureLayout(regions, kind) {
    if (!kind || (regions.name?.length ?? 0) <= 1) return false;
    return regions.name.some(line => line.baseline > kind.baseline);
}

function lowTypeFamily(regions, kind) {
    if (!kind || kind.baseline <= LOW_TYPE_BASELINE) return null;
    return regions.pre?.length ? 'class' : 'saga';
}

function determineFamily(regions, name, kind) {
    if (isWalkerLayout(regions, name)) return 'walker';
    if (regions.chapter?.length)
        return regions.pt?.length ? 'sagaCreature' : 'saga';
    if (isAdventureLayout(regions, kind)) return 'adventure';
    if (isTokenLayout(name, kind)) return 'token';
    const low = lowTypeFamily(regions, kind);
    if (low) return low;
    if (isLevelerLayout(regions.rules)) return 'leveler';
    return 'main';
}

function groupByRegion(lines) {
    const regions = {};
    for (const line of lines) {
        if (!regions[line.region]) regions[line.region] = [];
        regions[line.region].push(line);
    }
    return regions;
}

export function facts(lines) {
    const regions = groupByRegion(lines);
    const name = firstLine(regions.name);
    const kind = firstLine(regions.type);
    const family = determineFamily(regions, name, kind);
    const [low, high] = FACE_SYMBOL_NAME_LEFT;
    const hasFaceSymbol = Boolean(
        name && family !== 'token' && name.left > low && name.left < high
    );
    const result = {
        family,
        template: TEMPLATES[family],
        faceSymbol: hasFaceSymbol,
        colorIndicator: Boolean(kind && kind.left > INDICATOR_TYPE_LEFT)
    };
    if (family === 'walker')
        result.tall = Boolean(kind && kind.baseline < TALL_WALKER_TYPE_BASELINE);
    return result;
}

function resolveWatermark(visual, template, rotated) {
    if (!WATERMARK_TEMPLATES.has(template) || rotated) return null;
    const wm = visual.watermark ?? null;
    return wm && wm !== 'none' ? wm : null;
}

function resolveSourceTemplate(visual, family, template, rotated) {
    if (rotated) return template;
    const rendererTemplates = SOURCE_TEMPLATES[visual.renderer] ?? {};
    return rendererTemplates[family] ?? rendererTemplates.default ?? template;
}

function resolveFaceSymbol(visual) {
    return visual.face && visual.face !== 'none' ? visual.face : null;
}

function resolveColors(visual) {
    const indicator = visual.indicator ?? [];
    const colors = COLORS.filter((_, i) => Boolean(indicator[i]));
    return colors.length ? colors : null;
}

export function cardFacts(lineFacts, visual) {
    const rotated = visual.layout !== 'normal';
    const template = rotated ? ROTATED_TEMPLATES[visual.layout] : lineFacts.template;
    const layout = rotated
        ? visual.layout
        : (FACE_LAYOUTS[visual.face] ?? FAMILY_LAYOUTS[lineFacts.family]);
    const sourceTemplate = resolveSourceTemplate(
        visual, lineFacts.family, template, rotated
    );

    return {
        renderer: visual.renderer,
        layout,
        template,
        sourceTemplate,
        faceSymbol: resolveFaceSymbol(visual),
        rarity: visual.rarity ?? null,
        colorIndicator: resolveColors(visual),
        watermark: resolveWatermark(visual, template, rotated)
    };
}
