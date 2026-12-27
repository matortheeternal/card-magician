function stationLine({ range, text }) {
    if (!range) return text;
    return `${range} | ${text}`;
}

export default function stationRulesText({ intro, levels }) {
    return [intro, ...levels.map(stationLine)].filter(Boolean).join('\n');
}
