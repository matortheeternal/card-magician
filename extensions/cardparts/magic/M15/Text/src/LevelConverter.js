export const levelCardExpr = activeGame.textStructures.levelCardExpr;

function generateLevelsHTML(levels, convertParagraphs) {
    return levels.map((level, index) => (
        `<div class="creature-level level-${index + 1}">
            <div class="level-arrow">
                <div class="level-label">LEVEL</div>
                <auto-fit-line class="level-range" min="6">${level.range}</auto-fit-line>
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
    match(str) {
        return activeGame.textStructures.matchLevels(str);
    },
    convert(match, { convertParagraphs }) {
        const startText = match[1];
        const levels = activeGame.textStructures.parseLevels(match[2]);
        return (
            `<auto-fit-text class="level-start" max="16">
                ${convertParagraphs(startText)}
            </auto-fit-text>
            ${generateLevelsHTML(levels, convertParagraphs)}`
        );
    }
};
