const COST_HEADER = '([^\\n:]+):\\s*(Level\\s+\\d+)';
const COSTLESS_HEADER = ':\\s*([^\\n]+?)';
const CLASS_HEADER_MATCH = `^(?:${COST_HEADER}|${COSTLESS_HEADER})[ \\t]*(?:\\n|$)`;
const COST_HEADER_LA = '[^\\n:]+:\\s*Level\\s+\\d+';
const COSTLESS_HEADER_LA = ':\\s*[^\\n]+?';
const HEADER_LOOKAHEAD = `^(?:${COST_HEADER_LA}|${COSTLESS_HEADER_LA})[ \\t]*(?:\\n|$)`;
const classCardExpr = new RegExp(`^([\\s\\S]*?)(${HEADER_LOOKAHEAD}[\\s\\S]*)$`, 'mi');
const classLevelExpr = new RegExp(
    `${CLASS_HEADER_MATCH}([\\s\\S]*?)(?=${HEADER_LOOKAHEAD}|$)`,
    'mgi'
);

function renderLevelContent(content, convertParagraphs) {
    const trimmed = content.trim();
    if (!trimmed) return '<div class="class-level-content"></div>';
    return `<div class="class-level-content">${convertParagraphs(trimmed)}</div>`;
}

function renderLevel(cost, label, content, convertParagraphs) {
    const costHtml = cost ? convertParagraphs(`${cost.trim()}:`) : '';
    return (
        `<div class="class-level-bar">
            <div class="class-level-cost">${costHtml}</div>
            <div class="class-level-label">${activeGame.typographicQuotes(label)}</div>
        </div>
        ${renderLevelContent(content, convertParagraphs)}`
    );
}

export const ClassLevelConverter = {
    match(str) {
        return str.match(classCardExpr);
    },
    convert(match, { convertParagraphs }) {
        const parts = [];
        const level1 = match[1].trim();
        if (level1) parts.push(renderLevelContent(level1, convertParagraphs));

        for (const [, cost, levelLabel, customLabel, content]
            of match[2].matchAll(classLevelExpr)) {
            const label = levelLabel || customLabel;
            parts.push(renderLevel(cost, label, content, convertParagraphs));
        }

        return parts.join('\n');
    }
};
