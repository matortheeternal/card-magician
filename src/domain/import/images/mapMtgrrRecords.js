const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const FACE_SYMBOL_MAP = {
    day: 'day',
    night: 'night',
    modal_front: 'modal_front/autodetect',
    modal_back: 'modal_back/autodetect'
};

const PAIR_BACK_FOR_FRONT = {
    day: 'night',
    modal_front: 'modal_back'
};

const VALID_RARITIES = new Set(['common', 'uncommon', 'rare', 'mythic', 'special']);
const HALVES_TEMPLATES = new Set([
    'magic/M15/Split',
    'magic/M15/Aftermath',
    'magic/M15/Room'
]);
const TEXT_PART_KEYS = [
    'name', 'rulesText', 'flavorText', 'power', 'toughness', 'loyalty'
];
const LOYALTY_ABILITY = /^[+−-]?(?:\d+|X): /;
const TALL_WALKER_ABILITIES = 5;
const TALL_WALKER_PARAGRAPHS = 6;
const TYPE_LINE_SPLIT = /\s+[—–]\s+/;
const PATH_SPLIT = /[\\/]/;
const LINE_SPLIT = /\r?\n/;

export function baseNameOf(filePath) {
    if (!filePath) return '';
    return String(filePath).split(PATH_SPLIT).pop() ?? '';
}

export function isSupportedImageFile(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return false;
    return IMAGE_EXTENSIONS.has(name.slice(dot).toLowerCase());
}

/**
 * Filters top-level DirectoryEntry objects to supported image files, sorted by name.
 *
 * @param {Array<{ entry?: string, name?: string, type?: string,
 *   isFile?: boolean, isDirectory?: boolean }>} entries
 * @returns {Array<{ entry?: string, name?: string, type?: string }>}
 */
export function filterAndSortImageEntries(entries) {
    const entryName = item => item?.entry ?? item?.name ?? '';
    return entries
        .filter(item => {
            const name = entryName(item);
            if (!name) return false;
            if (item.type && item.type !== 'FILE') return false;
            if (item.isDirectory === true || item.isFile === false) return false;
            return isSupportedImageFile(name);
        })
        .sort((a, b) => entryName(a).localeCompare(entryName(b)));
}

/**
 * Parses MTGRR JSONL output into an array of record objects.
 *
 * @param {string} jsonlText
 * @returns {object[]}
 */
export function parseMtgrrJsonl(jsonlText) {
    if (!jsonlText) return [];
    const records = [];
    for (const rawLine of jsonlText.split(LINE_SPLIT)) {
        const line = rawLine.trim();
        if (!line) continue;
        records.push(JSON.parse(line));
    }
    return records;
}

export function splitTypeLine(typeLine) {
    if (!typeLine || !typeLine.trim()) return {};
    const match = TYPE_LINE_SPLIT.exec(typeLine);
    if (!match) return { superType: typeLine.trim() };
    const superType = typeLine.slice(0, match.index).trim();
    const subType = typeLine.slice(match.index + match[0].length).trim();
    const result = {};
    if (superType) result.superType = superType;
    if (subType) result.subType = subType;
    return result;
}

function present(value) {
    return value !== null && value !== undefined && value !== '';
}

function mapPartFields(fields, parseManaCost) {
    if (!fields) return {};
    const target = { ...splitTypeLine(fields.typeLine) };
    if (present(fields.manaCost))
        target.manaCost = parseManaCost(String(fields.manaCost));
    for (const key of TEXT_PART_KEYS)
        if (present(fields[key])) target[key] = String(fields[key]);
    if (target.power || target.toughness) target.showPT = true;
    return target;
}

function walkerFrameOptions(rulesText) {
    if (!rulesText) return null;
    const paragraphs = rulesText.split('\n').filter(line => line.trim());
    const abilities = paragraphs.filter(line => LOYALTY_ABILITY.test(line)).length;
    if (abilities >= TALL_WALKER_ABILITIES || paragraphs.length >= TALL_WALKER_PARAGRAPHS)
        return { tall: true };
    return null;
}

function applyColorAndRarity(face, fields, template) {
    if (Array.isArray(fields.colorIndicator) && fields.colorIndicator.length > 0) {
        face.colorOverride = fields.colorIndicator
            .map(color => String(color).toLowerCase())
            .filter(Boolean);
    }
    if (template !== 'magic/M15/Token' && VALID_RARITIES.has(fields.rarity))
        face.rarity = fields.rarity;
}

function applySubcards(face, record, template, parseManaCost) {
    if (record.parts?.adventure)
        face.adventure = mapPartFields(record.parts.adventure, parseManaCost);
    if (!HALVES_TEMPLATES.has(template)) return;
    face.top = record.parts?.top
        ? mapPartFields(record.parts.top, parseManaCost)
        : {};
    face.bottom = record.parts?.bottom
        ? mapPartFields(record.parts.bottom, parseManaCost)
        : {};
}

function applyFaceMetadata(face, record, template) {
    const faceSymbol = record.faceSymbol && FACE_SYMBOL_MAP[record.faceSymbol];
    if (faceSymbol) face.faceSymbol = faceSymbol;
    if (template === 'magic/M15/Walker') {
        const otherFrameOptions = walkerFrameOptions(face.rulesText);
        if (otherFrameOptions) face.otherFrameOptions = otherFrameOptions;
    }
}

export function mapFaceRecord(record, parseManaCost) {
    const template = record.template || 'magic/M15/Main';
    const fields = record.fields ?? {};
    const face = {
        template,
        ...mapPartFields(fields, parseManaCost)
    };
    if (present(fields.preText)) face.preText = String(fields.preText);
    if (present(fields.postText)) face.postText = String(fields.postText);
    applyColorAndRarity(face, fields, template);
    applyFaceMetadata(face, record, template);
    applySubcards(face, record, template, parseManaCost);
    return face;
}

function isFrontBackOrder(front, back) {
    return PAIR_BACK_FOR_FRONT[front.faceSymbol] === back.faceSymbol;
}

function matchDoubleFacedPair(first, second) {
    if (!first || !second || first.error || second.error) return null;
    if (isFrontBackOrder(first, second)) return { front: first, back: second };
    if (isFrontBackOrder(second, first)) return { front: second, back: first };
    return null;
}

function attentionReason(record) {
    if (record.unread) return String(record.unread);
    if (!record.fields?.name || !String(record.fields.name).trim()) return 'no name read';
    return null;
}

function recordRenderer(renderers, record) {
    if (!record.renderer) return;
    renderers[record.renderer] = (renderers[record.renderer] ?? 0) + 1;
}

/**
 * Converts parsed MTGRR records into Card Magician card data objects and a summary.
 *
 * @param {object[]} records
 * @param {{ parseManaCost?: (cost: string) => any }} [options]
 * @returns {{ cards: object[], summary: object }}
 */
export function mapMtgrrRecords(records, { parseManaCost } = {}) {
    const parseCost = parseManaCost
        ?? (cost => ({ __type: 'ManaCost', symbols: cost }));
    const cards = [];
    const pairs = [];
    const skipped = [];
    const needsAttention = [];
    const renderers = {};

    const checkAttention = record => {
        const reason = attentionReason(record);
        if (reason) needsAttention.push({ fileName: baseNameOf(record.image), reason });
    };

    for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const fileName = baseNameOf(record.image);

        if (record.error) {
            const reason = String(record.error);
            skipped.push({ fileName, reason });
            needsAttention.push({ fileName, reason });
            continue;
        }

        const pair = matchDoubleFacedPair(record, records[i + 1]);
        if (pair) {
            recordRenderer(renderers, pair.front);
            recordRenderer(renderers, pair.back);
            checkAttention(pair.front);
            checkAttention(pair.back);

            const frontFile = baseNameOf(pair.front.image);
            const backFile = baseNameOf(pair.back.image);
            const front = mapFaceRecord(pair.front, parseCost);
            const back = mapFaceRecord(pair.back, parseCost);
            cards.push({
                front,
                back,
                notes: `Imported from:\nFront: ${frontFile}\nBack: ${backFile}`
            });
            pairs.push({
                frontFile,
                backFile,
                frontName: front.name ?? '',
                backName: back.name ?? ''
            });
            i++;
            continue;
        }

        recordRenderer(renderers, record);
        checkAttention(record);
        cards.push({
            front: mapFaceRecord(record, parseCost),
            notes: `Imported from: ${fileName}`
        });
    }

    return {
        cards,
        summary: {
            importedCount: cards.length,
            pairCount: pairs.length,
            pairs,
            renderers,
            needsAttention,
            skipped
        }
    };
}

function plural(count, singular, pluralWord = `${singular}s`) {
    return `${count} ${count === 1 ? singular : pluralWord}`;
}

function formatPairLine(pair) {
    const label = pair.frontName && pair.backName
        ? `${pair.frontName} // ${pair.backName}`
        : `${pair.frontFile} + ${pair.backFile}`;
    return `  • ${label} (${pair.frontFile}, ${pair.backFile})`;
}

function appendSection(lines, heading, items) {
    if (!items?.length) return;
    lines.push('', heading, ...items);
}

export function formatImportSummary(summary) {
    const lines = [
        `Imported ${plural(summary.importedCount, 'card')}`
        + ` (${plural(summary.pairCount, 'double-faced pair')}).`
    ];
    const rendererEntries = Object.entries(summary.renderers ?? {});
    if (rendererEntries.length) {
        const parts = rendererEntries.map(([name, count]) => `${name}: ${count}`);
        lines.push(`Detected renderers: ${parts.join(', ')}.`);
    }
    if (summary.importedCount > 0) {
        lines.push(
            'Note: Rarity is a best guess from the set symbol color and may need review.'
        );
    }
    appendSection(
        lines, 'Double-faced pairs:', summary.pairs?.map(formatPairLine)
    );
    appendSection(
        lines,
        `Skipped files (${summary.skipped?.length ?? 0}):`,
        summary.skipped?.map(item => `  • ${item.fileName} — ${item.reason}`)
    );
    appendSection(
        lines,
        `Needs attention (${summary.needsAttention?.length ?? 0}):`,
        summary.needsAttention?.map(item => `  • ${item.fileName} — ${item.reason}`)
    );
    return lines.join('\n');
}
