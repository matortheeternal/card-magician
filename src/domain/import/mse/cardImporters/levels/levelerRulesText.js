function levelStats({ power, toughness }) {
    if (!power && !toughness) return '';
    return `${power}/${toughness}`;
}

function levelLines(level) {
    if (!level.range) return [level.text];
    return [`LEVEL ${level.range}`, levelStats(level), level.text];
}

export default function levelerRulesText({ intro, levels }) {
    const lines = [intro];
    for (const level of levels) lines.push(...levelLines(level));
    return lines.filter(Boolean).join('\n');
}
