const L = localize('game-magic');

function pairLine(pair) {
    const files = `${pair.frontFile}, ${pair.backFile}`;
    if (!pair.frontName || !pair.backName) return `  • ${files}`;
    return `  • ${pair.frontName} // ${pair.backName} (${files})`;
}

function fileLine(item) {
    return `  • ${item.fileName} — ${item.reason}`;
}

function section(heading, lines) {
    if (!lines.length) return [];
    return ['', heading, ...lines];
}

function headline(summary) {
    const { importedCount, pairCount } = summary;
    return L`Imported ${importedCount} cards (${pairCount} double-faced pairs).`;
}

function rendererLine(renderers) {
    const entries = Object.entries(renderers);
    if (!entries.length) return [];
    const list = entries.map(([name, count]) => `${name}: ${count}`).join(', ');
    return [L`Detected renderers: ${list}.`];
}

export function formatImportSummary(summary) {
    const { pairs, skipped, needsAttention, renderers } = summary;
    return [
        headline(summary),
        ...rendererLine(renderers),
        ...section(L`Double-faced pairs:`, pairs.map(pairLine)),
        ...section(L`Skipped files (${skipped.length}):`, skipped.map(fileLine)),
        ...section(
            L`Needs attention (${needsAttention.length}):`, needsAttention.map(fileLine)
        )
    ].join('\n');
}
