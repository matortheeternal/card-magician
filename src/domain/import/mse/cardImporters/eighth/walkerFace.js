import { convertRulesText } from '../../cardPropertyImporters.js';

const SOFT_LINE_BREAK_PATTERN = /<soft-line>\n<\/soft-line>/g;
const COST_KEYS = [
    'loyalty_cost_1', 'loyalty_cost_2', 'loyalty_cost_3', 'loyalty_cost_4'
];

export const WALKER_TEMPLATE = 'magic/Eighth/Walker';

export function walkerFieldLocations(face, costKeys, textKey) {
    const costs = costKeys.map((key, index) => [key, [face, COST_KEYS[index]]]);
    return { ...Object.fromEntries(costs), [textKey]: [face, 'ability_text'] };
}

export function walkerOptions({ frame = 'standard', tall = false } = {}) {
    return { frame, otherFrameOptions: { tall } };
}

function formatAbility(text, cost) {
    const loyaltyCost = convertRulesText(cost).trim();
    return loyaltyCost ? `${loyaltyCost}: ${text.trim()}` : text.trim();
}

export function walkerRulesText(value, fields) {
    const text = convertRulesText(value.replaceAll(SOFT_LINE_BREAK_PATTERN, ' '));
    return text.split('\n')
        .map((paragraph, index) => formatAbility(paragraph, fields[COST_KEYS[index]]))
        .filter(Boolean)
        .join('\n');
}

export const walkerPropImporters = {
    ability_text: (value, cmCardFace, adapter, fields) => {
        cmCardFace.rulesText = walkerRulesText(value, fields);
    },
    loyalty: (value, cmCardFace) => cmCardFace.loyalty = value
};
