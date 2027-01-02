import { findTextBox } from './textBoxes.js';
import {
    hasD20Rows, matchChoices, matchLevels, matchMutate, matchStation, matchStatBox,
    parseList
} from '../cardTraits/textStructures.js';

export const DEFAULT_TARGET_MIN_FONT_SIZE = 16;

const REGULAR_WIDTH = 0.429;
const ITALIC_WIDTH = 0.396;
const SYMBOL_WIDTH = 0.97 * (0.8 + 0.09);
const LINE_HEIGHT = 0.97;
const FLAVOR_BAR_HEIGHT = 12 + 1 - 3;
const FLAVOR_MARGINS = 0.2 + 0.2;
const MIN_FONT_SIZE = 8;
const FIT_EPSILON = 0.5;
const SEARCH_STEPS = 6;
const SEARCH_STEP = 0.1;
const MAX_FLAVOR_LINES = 8;
const PARAGRAPH = { gap: 0.5, leadingGap: 0, indent: 0 };
const BULLET = { gap: 0.3, leadingGap: 0.3 - 0.2, indent: 18 - 5 };

const CARD_NAME = /CARDNAME|~/g;
const LEGEND_NAME = /LEGENDNAME|@/g;
const LEGEND_SHORT_NAME = /^([^,]+),/;
const REMINDER_SPLIT = /(\([^()]*\))/;
const REMINDER_START = /^\(/;
const SPACE_SPLIT = /(\s+)/;
const SPACES = /^\s+$/;
const SYMBOLS = /\{[^{}]+\}/g;
const MARKUP = /<[^>]*>|[*_]/g;
const FIRST_LINE = /^([^\n]*)\n*/;
const LEADING_NEWLINES = /^\n+/;
const LINE_BREAK = /\r?\n/;
const PLAIN_STRUCTURES = new Set([undefined, null, '', 'auto', 'none']);
const STRUCTURE_MATCHERS = [
    matchLevels, matchStation, matchStatBox, matchMutate, hasD20Rows
];

function pieceWidth(piece, characterWidth) {
    const symbols = piece.match(SYMBOLS)?.length ?? 0;
    const characters = piece.replace(SYMBOLS, '').length;
    return symbols * SYMBOL_WIDTH + characters * characterWidth;
}

function styledPieces(line, italic) {
    const pieces = [];
    for (const part of line.split(REMINDER_SPLIT)) {
        const flipped = REMINDER_START.test(part) ? !italic : italic;
        const characterWidth = flipped ? ITALIC_WIDTH : REGULAR_WIDTH;
        const parts = part.split(SPACE_SPLIT).filter(Boolean);
        pieces.push(...parts.map(text => ({
            isSpace: SPACES.test(text),
            width: pieceWidth(text, characterWidth),
            spaceWidth: characterWidth
        })));
    }
    return pieces;
}

function measureWords(line, italic = false) {
    const words = [];
    let word = null;
    let spaceBefore = 0;
    for (const piece of styledPieces(line.replace(MARKUP, ''), italic)) {
        if (piece.isSpace) {
            word = null;
            spaceBefore = piece.spaceWidth;
            continue;
        }
        if (word) {
            word.width += piece.width;
            continue;
        }
        word = { width: piece.width, spaceBefore };
        words.push(word);
    }
    return words;
}

function wrappedLines(words, lineWidth) {
    let lines = 1;
    let used = 0;
    for (const { width, spaceBefore } of words) {
        const extended = used ? used + spaceBefore + width : width;
        if (used && extended > lineWidth) {
            lines++;
            used = width;
            continue;
        }
        used = extended;
    }
    return lines;
}

function expandNames(line, name) {
    const legendName = name.match(LEGEND_SHORT_NAME)?.[1] ?? name;
    return line.replace(CARD_NAME, name).replace(LEGEND_NAME, legendName);
}

function entry(kind, line, entries, name) {
    const gap = entries.length ? kind.gap : kind.leadingGap;
    return { words: measureWords(expandNames(line, name)), indent: kind.indent, gap };
}

function pushList(list, entries, name) {
    for (const item of parseList(list))
        entries.push(entry(BULLET, item, entries, name));
    return list.length;
}

function nextEntries(remaining, entries, name) {
    const choices = matchChoices(remaining);
    if (choices) return pushList(choices[0], entries, name);
    const line = remaining.match(FIRST_LINE);
    entries.push(entry(PARAGRAPH, line[1], entries, name));
    return line[0].length;
}

function rulesEntries(text, name) {
    const entries = [];
    let remaining = (text || '').replace(LEADING_NEWLINES, '');
    while (remaining.length) {
        const length = nextEntries(remaining, entries, name);
        remaining = remaining.slice(length).replace(LEADING_NEWLINES, '');
    }
    return entries;
}

function flavorParagraphs(text) {
    return (text || '').split(LINE_BREAK)
        .filter(line => line.trim())
        .map(line => measureWords(line, true));
}

class TextBoxLayout {
    constructor(textBox, rules, flavor, extraFlavorLines = 0) {
        this.textBox = textBox;
        this.rules = rules;
        this.flavor = flavor;
        this.extraFlavorLines = extraFlavorLines;
    }

    withFlavorLines(lines) {
        return new TextBoxLayout(this.textBox, this.rules, [], lines);
    }

    get hasFlavor() {
        return this.flavor.length > 0 || this.extraFlavorLines > 0;
    }

    rulesHeight(size) {
        let height = 0;
        for (const { words, indent, gap } of this.rules) {
            const lines = wrappedLines(words, (this.textBox.width - indent) / size);
            height += (lines * LINE_HEIGHT + gap) * size;
        }
        return height;
    }

    flavorHeight(size) {
        if (!this.hasFlavor) return 0;
        let lines = this.extraFlavorLines;
        for (const words of this.flavor)
            lines += wrappedLines(words, this.textBox.width / size);
        const bar = this.rules.length ? FLAVOR_BAR_HEIGHT : 0;
        return bar + (lines * LINE_HEIGHT + FLAVOR_MARGINS) * size;
    }

    fitsAt(size) {
        const height = this.rulesHeight(size) + this.flavorHeight(size);
        return height <= this.textBox.height + FIT_EPSILON;
    }

    get fittedSize() {
        const max = this.textBox.maxFontSize;
        if (this.fitsAt(max)) return max;
        if (!this.fitsAt(MIN_FONT_SIZE)) return MIN_FONT_SIZE;
        let low = MIN_FONT_SIZE;
        let high = max;
        for (let i = 0; i < SEARCH_STEPS; i++) {
            const mid = Math.round((low + high) / 2 / SEARCH_STEP) * SEARCH_STEP;
            if (this.fitsAt(mid)) {
                low = mid;
                continue;
            }
            high = mid;
        }
        return low;
    }

    flavorCapacity(minimumSize) {
        if (!this.textBox.supportsFlavor) return null;
        let lines = 0;
        while (lines < MAX_FLAVOR_LINES) {
            if (this.withFlavorLines(lines + 1).fittedSize < minimumSize) break;
            lines++;
        }
        return lines;
    }
}

function hasSpecialStructure(face) {
    if (!PLAIN_STRUCTURES.has(face.textStructure)) return true;
    if (face.textStructure === 'none') return false;
    return STRUCTURE_MATCHERS.some(matches => Boolean(matches(face.rulesText || '')));
}

export function targetMinFontSize(project) {
    return parseFloat(project?.targetMinFontSize) || DEFAULT_TARGET_MIN_FONT_SIZE;
}

export function estimateTextFit(face, minimumSize) {
    const textBox = findTextBox(face);
    if (!textBox || hasSpecialStructure(face)) return null;
    const rules = rulesEntries(face.rulesText, face.name || '');
    const layout = new TextBoxLayout(textBox, rules, flavorParagraphs(face.flavorText));
    return {
        textSize: layout.fittedSize,
        flavorLines: layout.withFlavorLines(0).flavorCapacity(minimumSize)
    };
}
