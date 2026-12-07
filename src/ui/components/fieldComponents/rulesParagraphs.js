function isSingleParagraphBreak(code, offset) {
    return offset > 0 && code[offset - 1] !== '\n' && code[offset + 1] !== '\n';
}

function paragraphBreakSpan() {
    const span = document.createElement('span');
    span.className = 'cm-paragraph-break';
    span.textContent = '\n';
    return span;
}

function splitParagraphBreaks(node, start, code) {
    const text = node.data;
    if (!text.includes('\n')) return;
    const fragment = document.createDocumentFragment();
    let segmentStart = 0;
    let changed = false;
    for (let index = 0; index < text.length; index++) {
        if (text[index] !== '\n') continue;
        if (!isSingleParagraphBreak(code, start + index)) continue;
        if (index > segmentStart)
            fragment.append(document.createTextNode(text.slice(segmentStart, index)));
        fragment.append(paragraphBreakSpan());
        segmentStart = index + 1;
        changed = true;
    }
    if (!changed) return;
    if (segmentStart < text.length)
        fragment.append(document.createTextNode(text.slice(segmentStart)));
    node.replaceWith(fragment);
}

export function markParagraphBreaks(editor) {
    const code = editor.textContent;
    if (!code?.includes('\n')) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let offset = 0;
    for (const node of nodes) {
        const { length } = node;
        splitParagraphBreaks(node, offset, code);
        offset += length;
    }
}
