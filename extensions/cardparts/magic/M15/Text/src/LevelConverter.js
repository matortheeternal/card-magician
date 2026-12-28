function generateLevelsHTML(levels, convertParagraphs, convertInline) {
    return levels.map((level, index) => (
        `<div class="creature-level level-${index + 1}">
            <div class="level-arrow">
                <div class="level-label">${level.label ?? 'LEVEL'}</div>
                <auto-fit-line class="level-range" min="6">
                    ${convertInline(level.range)}
                </auto-fit-line>
            </div>
            <auto-fit-text class="level-content">
                ${convertParagraphs(level.content)}
            </auto-fit-text>
            <div class="level-stats">
                <div class="pt-text">${level.pt}</div>
            </div>
        </div>`
    )).join('');
}

export const LevelConverter = {
    match(str, result, { forcedStructure } = {}) {
        const { matchLevels, matchForcedLevels } = activeGame.textStructures;
        return forcedStructure ? matchForcedLevels(str) : matchLevels(str);
    },
    convert(match, { convertParagraphs, convertInline }) {
        const startText = match.startText ?? match[1];
        const levels = match.levels ?? activeGame.textStructures.parseLevels(match[2]);
        return (
            `<auto-fit-text class="level-start" max="16">
                ${convertParagraphs(startText)}
            </auto-fit-text>
            ${generateLevelsHTML(levels, convertParagraphs, convertInline)}`
        );
    }
};
