// Saga chapter and reminder assembly helpers (split from assemble.js).

const STACKED_BADGES = { mse: 0.5 };
const STACKED_BADGES_DEFAULT = 0.09;
export const CHAPTERS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function byPosition(lines) {
    return [...lines].sort((a, b) => (a.baseline - b.baseline) || (a.left - b.left));
}

export function minIndexBy(items, scoreFn) {
    if (!items.length) return -1;
    let bestIdx = 0;
    let bestScore = scoreFn(items[0], 0);
    for (let i = 1; i < items.length; i++) {
        const score = scoreFn(items[i], i);
        if (score < bestScore) {
            bestScore = score;
            bestIdx = i;
        }
    }
    return bestIdx;
}

export function groupDistance(middle, group) {
    const top = group[0].baseline - group[0].em;
    const bottom = group.at(-1).baseline;
    if (top <= middle && middle <= bottom) return 0;
    return Math.min(Math.abs(middle - top), Math.abs(middle - bottom));
}

function rendererOf(template) {
    return (template || '').split('/')[0];
}

function badgeGroups(badges, template = null) {
    const stacked = STACKED_BADGES[rendererOf(template)] ?? STACKED_BADGES_DEFAULT;
    const groups = [];
    for (const badge of byPosition(badges)) {
        const last = groups.at(-1)?.at(-1);
        const isStacked = last
            && badge.baseline - badge.em - last.baseline < stacked * badge.em;
        if (isStacked) {
            groups.at(-1).push(badge);
            continue;
        }
        groups.push([badge]);
    }
    return groups;
}

function resolveChapterMarks(badges, chapters, template) {
    const marks = badgeGroups(badges, template).map(stack => {
        const middle = (stack[0].baseline - stack[0].em + stack.at(-1).baseline) / 2;
        const numerals = stack.map(b => b.text).join(', ');
        const anchorIdx = minIndexBy(chapters, group => groupDistance(middle, group));
        return { middle, numerals, anchor: anchorIdx >= 0 ? anchorIdx : null };
    });

    for (const mark of marks) {
        if (mark.anchor === null) continue;
        const rivals = marks.filter(other => other.anchor === mark.anchor);
        const winnerIdx = minIndexBy(
            rivals, other => groupDistance(other.middle, chapters[mark.anchor])
        );
        if (rivals[winnerIdx] !== mark) mark.anchor = null;
    }
    return marks;
}

function widestGapStart(chapters, prevAnchor, anchor) {
    let bestStart = prevAnchor + 1;
    let bestGap = -Infinity;
    for (let start = prevAnchor + 1; start <= anchor; start++) {
        const gap = chapters[start][0].baseline - chapters[start - 1].at(-1).baseline;
        if (gap > bestGap) {
            bestGap = gap;
            bestStart = start;
        }
    }
    return bestStart;
}

function computeChapterSpans(marks, chapters) {
    const anchored = marks
        .filter(mark => mark.anchor !== null)
        .sort((a, b) => a.anchor - b.anchor);
    const starts = new Map();
    for (let index = 0; index < anchored.length; index++) {
        const mark = anchored[index];
        if (index === 0) {
            starts.set(mark.anchor, 0);
            continue;
        }
        starts.set(
            mark.anchor, widestGapStart(chapters, anchored[index - 1].anchor, mark.anchor)
        );
    }

    const sortedStarts = [...starts.values()].sort((a, b) => a - b);
    const spans = new Map();
    for (let i = 0; i < sortedStarts.length; i++) {
        const end = i + 1 < sortedStarts.length ? sortedStarts[i + 1] : chapters.length;
        spans.set(sortedStarts[i], end);
    }
    return { starts, spans };
}

export function sagaText(groups, badges, template, joinParagraph) {
    const cutIdx = groups.findIndex(group => joinParagraph(group).trim() === '---');
    const splitAt = cutIdx >= 0 ? cutIdx : groups.length;
    const chapters = groups.slice(0, splitAt);
    const rest = groups.slice(splitAt).map(joinParagraph);

    if (!badges.length) {
        const numbered = chapters.map((group, index) => {
            const numeral = CHAPTERS[Math.min(index, CHAPTERS.length - 1)];
            return `${numeral} — ${joinParagraph(group)}`;
        });
        return [...numbered, ...rest].join('\n');
    }

    const marks = resolveChapterMarks(badges, chapters, template);
    const { starts, spans } = computeChapterSpans(marks, chapters);
    const lines = [];
    for (const mark of [...marks].sort((a, b) => a.middle - b.middle)) {
        if (mark.anchor === null) {
            lines.push(`${mark.numerals} — `);
            continue;
        }
        const start = starts.get(mark.anchor);
        const texts = chapters.slice(start, spans.get(start)).map(joinParagraph);
        lines.push(`${mark.numerals} — ${texts[0]}`);
        lines.push(...texts.slice(1));
    }
    return [...lines, ...rest].join('\n');
}

export function lastSagaChapter(lines, paragraphCount) {
    const badges = lines
        .filter(l => l.region === 'chapter' && CHAPTERS.includes(l.text))
        .map(l => l.text);
    if (!badges.length)
        return CHAPTERS[Math.min(Math.max(paragraphCount, 1), CHAPTERS.length) - 1];
    let bestIdx = -1;
    for (const badge of badges) {
        const idx = CHAPTERS.indexOf(badge);
        if (idx > bestIdx) bestIdx = idx;
    }
    return CHAPTERS[bestIdx];
}
