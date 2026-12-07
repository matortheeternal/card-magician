const TOKENS = /\S+|\s+/g;
const WHITESPACE = /^\s+$/;
const SIMILARITY_THRESHOLD = 0.55;

function tokenize(text) {
    return (text ?? '').match(TOKENS) ?? [];
}

function lcsTable(left, right) {
    const rows = left.length + 1;
    const cols = right.length + 1;
    const table = Array.from({ length: rows }, () => new Uint16Array(cols));
    for (let i = left.length - 1; i >= 0; i--) {
        for (let j = right.length - 1; j >= 0; j--) {
            table[i][j] = left[i] === right[j]
                ? table[i + 1][j + 1] + 1
                : Math.max(table[i + 1][j], table[i][j + 1]);
        }
    }
    return table;
}

function pushChunk(chunks, kind, text) {
    const last = chunks.at(-1);
    if (last && last.kind === kind) {
        last.text += text;
        return;
    }
    chunks.push({ kind, text });
}

function backtrack(left, right, table) {
    const chunks = [];
    let i = 0;
    let j = 0;
    while (i < left.length && j < right.length) {
        if (left[i] === right[j]) {
            pushChunk(chunks, 'same', left[i]);
            i += 1;
            j += 1;
            continue;
        }
        if (table[i + 1][j] >= table[i][j + 1]) {
            pushChunk(chunks, 'removed', left[i]);
            i += 1;
            continue;
        }
        pushChunk(chunks, 'added', right[j]);
        j += 1;
    }
    while (i < left.length) pushChunk(chunks, 'removed', left[i++]);
    while (j < right.length) pushChunk(chunks, 'added', right[j++]);
    return chunks;
}

export function diffReminderText(baseText, otherText) {
    const left = tokenize(baseText);
    const right = tokenize(otherText);
    return backtrack(left, right, lcsTable(left, right));
}

function similarity(leftText, rightText) {
    const left = tokenize(leftText).filter(token => !WHITESPACE.test(token));
    const right = tokenize(rightText).filter(token => !WHITESPACE.test(token));
    const maxLen = Math.max(left.length, right.length);
    if (!maxLen) return 0;
    return lcsTable(left, right)[0][0] / maxLen;
}

export function closestReminder(target, candidates) {
    let best = null;
    let bestScore = SIMILARITY_THRESHOLD;
    for (const candidate of candidates) {
        if (candidate === target) continue;
        const score = similarity(candidate, target);
        if (score >= bestScore) {
            bestScore = score;
            best = candidate;
        }
    }
    return best;
}

export function buildHighlightFragment(reference, text) {
    const fragment = document.createDocumentFragment();
    for (const chunk of diffReminderText(reference, text)) {
        if (chunk.kind === 'removed') continue;
        if (chunk.kind === 'same') {
            fragment.append(document.createTextNode(chunk.text));
            continue;
        }
        const mark = document.createElement('mark');
        mark.className = 'reminder-diff';
        mark.textContent = chunk.text;
        fragment.append(mark);
    }
    return fragment;
}

export function buildReplaceDiffFragment(oldText, newText) {
    const fragment = document.createDocumentFragment();
    for (const chunk of diffReminderText(oldText, newText)) {
        if (chunk.kind === 'same') {
            fragment.append(document.createTextNode(chunk.text));
            continue;
        }
        const el = document.createElement(chunk.kind === 'removed' ? 'del' : 'ins');
        el.textContent = chunk.text;
        fragment.append(el);
    }
    return fragment;
}
