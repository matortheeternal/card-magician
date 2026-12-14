import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';

const CANON_SET_TYPES = new Set(['expansion', 'core', 'draft_innovation']);
const BASIC_TYPE_PATTERN = /\bBasic\b/i;
const LAND_TYPE_PATTERN = /\bLand\b/i;
const COLOR_KEYS = { W: 'w', U: 'u', B: 'b', R: 'r', G: 'g' };
const OUTPUT_PATH = path.resolve(
    'extensions/games/magic/src/domain/canonSets/canonSetStats.json'
);

function isBoosterCanonCard(card) {
    if (!card.booster || card.digital) return false;
    if (!CANON_SET_TYPES.has(card.set_type)) return false;
    return !BASIC_TYPE_PATTERN.test(card.type_line ?? '');
}

function cardColors(card) {
    return card.colors ?? card.card_faces?.[0]?.colors ?? [];
}

function getCardBucket(card) {
    const colors = cardColors(card);
    if (colors.length > 1) return 'm';
    if (colors.length === 1) return COLOR_KEYS[colors[0]] ?? 'c';
    const frontType = card.card_faces?.[0]?.type_line ?? card.type_line ?? '';
    return LAND_TYPE_PATTERN.test(frontType) ? 'l' : 'c';
}

function ensureSetEntry(sets, card) {
    if (sets.has(card.set)) return sets.get(card.set);
    const entry = {
        code: card.set,
        name: card.set_name,
        releasedAt: card.released_at,
        seen: new Set(),
        stats: { total: 0, w: 0, u: 0, b: 0, r: 0, g: 0, c: 0, m: 0, l: 0 }
    };
    sets.set(card.set, entry);
    return entry;
}

function recordCard(sets, card) {
    if (!isBoosterCanonCard(card)) return;
    const entry = ensureSetEntry(sets, card);
    const key = card.oracle_id || card.name;
    if (entry.seen.has(key)) return;
    entry.seen.add(key);
    entry.stats.total++;
    entry.stats[getCardBucket(card)]++;
}

async function readCards(filePath) {
    const raw = fs.createReadStream(filePath);
    const stream = filePath.endsWith('.gz') ? raw.pipe(zlib.createGunzip()) : raw;
    const lines = readline.createInterface({ input: stream, crlfDelay: Infinity });
    const sets = new Map();
    for await (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        recordCard(sets, JSON.parse(trimmed));
    }
    return sets;
}

function serializeStats(sets) {
    const entries = [...sets.values()]
        .filter(entry => entry.stats.total > 0)
        .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
    return Object.fromEntries(entries.map(entry => [entry.code, entry.stats]));
}

async function main() {
    const inputPath = process.argv[2];
    if (!inputPath) {
        console.error(
            'Usage: node tasks/generateCanonSetStats.js <default-cards.jsonl.gz>'
        );
        process.exit(1);
    }
    const sets = await readCards(inputPath);
    const manifest = serializeStats(sets);
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(manifest, null, 2) + '\n');
    const count = Object.keys(manifest).length;
    console.log(`Wrote stats for ${count} canon sets to ${OUTPUT_PATH}`);
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
