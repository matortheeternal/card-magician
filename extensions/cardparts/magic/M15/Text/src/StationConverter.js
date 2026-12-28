function generateStationsHTML(levels, convertParagraphs, convertInline) {
    return levels.map((level, index) => (
        `<div class="station-level level-${index + 2}">
            <div class="station-circle">
                <div>${convertInline(level.range)}</div>
            </div>
            <div class="station-content">
                ${convertParagraphs(level.content)}
            </div>
        </div>`
    )).join('');
}

export const StationConverter = {
    match(str, result, { forcedStructure } = {}) {
        const { matchStation, matchForcedStation } = activeGame.textStructures;
        return forcedStructure ? matchForcedStation(str) : matchStation(str);
    },
    convert(match, { convertParagraphs, convertInline }) {
        const startText = match.startText ?? match[1];
        const levels = match.levels
            ?? activeGame.textStructures.parseStationLevels(match[2]);
        return (
            `<div class="station-start level-1">
                ${convertParagraphs(startText)}
            </div>
            ${generateStationsHTML(levels, convertParagraphs, convertInline)}`
        );
    }
};
