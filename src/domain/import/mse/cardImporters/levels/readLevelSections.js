import { convertRulesText } from '../../cardPropertyImporters.js';

function fieldText(fields, key) {
    return convertRulesText(fields[key]).trim();
}

function readLevel(fields, keys) {
    return {
        range: fieldText(fields, keys.range),
        text: fieldText(fields, keys.text),
        power: fields[keys.power] ?? '',
        toughness: fields[keys.toughness] ?? ''
    };
}

export default function readLevelSections(fields, layout) {
    return {
        intro: fieldText(fields, layout.intro),
        levels: layout.levels.map(keys => readLevel(fields, keys))
    };
}
