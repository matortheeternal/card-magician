const NUMERIC_RANGE_EXPR = /^(\d+)[-\u2013\u2014](\d+)$/;

function formatRange(range) {
    return range.replace(NUMERIC_RANGE_EXPR, '$1\u2013$2');
}

function rowToHTML(row, index, { convertInline, convertLine }) {
    const stripeClass = index % 2 === 0 ? ' d20-stripe' : '';
    const rangeHTML = convertInline(formatRange(row.range));
    const contentHTML = convertLine(row.content);
    return (
        `<div class="d20-row${stripeClass}">`
        + `<span class="d20-range">${rangeHTML}</span> `
        + `<span class="d20-divider">|</span> `
        + `${contentHTML}`
        + `</div>`
    );
}

export const D20Converter = {
    match(str, result, { forcedStructure } = {}) {
        const { matchD20, matchForcedD20 } = activeGame.textStructures;
        return forcedStructure ? matchForcedD20(str) : matchD20(str);
    },
    convert(match, options) {
        const rows = activeGame.textStructures.parseD20Rows(match[0]);
        const rowsHTML = rows
            .map((row, index) => rowToHTML(row, index, options))
            .join('\n');
        return `<div class="d20-table">\n${rowsHTML}\n</div>`;
    }
};
