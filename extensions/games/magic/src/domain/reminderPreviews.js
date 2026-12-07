import {
    TEMPLATE_MARKER,
    parseKeywordLineContext,
    renderReminderSegments
} from 'oracle-of-pie';

const SAMPLE_VALUES = {
    number: ['2', '3', 'X'],
    parameter: ['2', '{2}', 'X'],
    cost: ['{2}', 'Sacrifice a creature'],
    type: ['Elves', 'Goblins'],
    quality: ['from red', 'from white, from blue, and from black'],
    name: ['Gisa, Glorious Resurrector', 'Sol Ring'],
    pt: ['2/2', '4/4'],
    self: ['Creature', 'Artifact']
};

const PARAM_KEYS = ['type', 'number', 'cost', 'quality', 'name', 'pt', 'parameter'];
const TRAILING_DIGITS = /\d+$/;
const IMPERATIVE_START = /^[A-Z][a-z]+ /;

function usedMarkers(template) {
    const keys = new Set();
    TEMPLATE_MARKER.lastIndex = 0;
    for (const match of (template ?? '').matchAll(TEMPLATE_MARKER))
        keys.add(match[1].replace(TRAILING_DIGITS, ''));
    return [...keys];
}

function sampleParameterText(paramKeys, variantIndex) {
    const parts = [];
    for (const key of paramKeys) {
        const list = SAMPLE_VALUES[key];
        if (!list) continue;
        parts.push(list[variantIndex % list.length]);
    }
    return parts.join(' ');
}

function formatKeywordLabel(name, paramText) {
    if (!paramText) return name;
    const separator = IMPERATIVE_START.test(paramText) ? '—' : ' ';
    return `${name}${separator}${paramText}`;
}

function buildSample(template, name, paramKeys, selfType, variantIndex) {
    const paramText = sampleParameterText(paramKeys, variantIndex);
    const cardContext = {
        typeLine: selfType,
        cardNames: new Set(SAMPLE_VALUES.name),
        legendary: new Set([SAMPLE_VALUES.name[0]])
    };
    const context = parseKeywordLineContext(name, paramText, cardContext);
    const rendered = renderReminderSegments(template, context);
    if (!rendered) return null;
    const label = paramKeys.length
        ? formatKeywordLabel(name, paramText)
        : `${name} (${selfType})`;
    return { label, text: rendered.text, segments: rendered.segments };
}

function sampleCount(markers) {
    const counts = markers.map(key => SAMPLE_VALUES[key]?.length ?? 1);
    return Math.min(3, Math.max(1, ...counts));
}

function selfTypeFor(hasSelf, index) {
    if (!hasSelf) return 'Creature';
    return SAMPLE_VALUES.self[index % SAMPLE_VALUES.self.length];
}

function collectPreviews(template, name, markers) {
    const paramKeys = PARAM_KEYS.filter(key => markers.includes(key));
    const hasSelf = markers.includes('self');
    const total = sampleCount(markers);
    const previews = [];
    for (let index = 0; index < total; index++) {
        const selfType = selfTypeFor(hasSelf, index);
        const sample = buildSample(template, name, paramKeys, selfType, index);
        if (sample && !previews.some(item => item.text === sample.text))
            previews.push(sample);
    }
    return previews;
}

export function previewReminderTemplate(template, mechanicName = '') {
    const trimmed = (template ?? '').trim();
    const markers = usedMarkers(trimmed);
    if (!trimmed || !markers.length) return [];
    const name = mechanicName.trim() || 'Mechanic';
    return collectPreviews(trimmed, name, markers);
}
