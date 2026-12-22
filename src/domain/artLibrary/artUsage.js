import { hashDistance, perceptualHashOfBytes } from './perceptualHash.js';

const MAX_LOOKALIKE_DISTANCE = 2;
const MIN_SET_BITS = 8;
const MAX_SET_BITS = 56;
const EMPTY_HASH = '0000000000000000';
const cardImageHashes = new Map();

function cardImages(card) {
    return [...card.files.fields].map(([, image]) => image)
        .filter(image => image?.imageUrl || image?.source?.hash);
}

function sourceHashes(card) {
    return new Set(cardImages(card).map(image => image.source?.hash).filter(Boolean));
}

function addCard(usage, hashes) {
    for (const hash of hashes) usage.set(hash, (usage.get(hash) ?? 0) + 1);
}

export function countArtUsage(cards) {
    const usage = new Map();
    for (const card of cards) addCard(usage, sourceHashes(card));
    return usage;
}

async function hashCardImage(image) {
    const bytes = await image.loadImageData();
    return bytes ? perceptualHashOfBytes(bytes) : null;
}

function perceptualHashOf(image) {
    if (!image.imageUrl) return Promise.resolve(null);
    if (!cardImageHashes.has(image.imageUrl))
        cardImageHashes.set(image.imageUrl, hashCardImage(image).catch(() => null));
    return cardImageHashes.get(image.imageUrl);
}

function isDistinctive(hash) {
    const setBits = hash ? hashDistance(hash, EMPTY_HASH) : 0;
    return setBits >= MIN_SET_BITS && setBits <= MAX_SET_BITS;
}

function findLookalike(hash, assets) {
    if (!isDistinctive(hash)) return null;
    return assets.find(asset => asset.perceptualHash
        && hashDistance(asset.perceptualHash, hash) <= MAX_LOOKALIKE_DISTANCE) ?? null;
}

async function libraryImagesOf(card, assets, knownHashes) {
    const hashes = new Set();
    for (const image of cardImages(card)) {
        const sourceHash = image.source?.hash;
        if (knownHashes.has(sourceHash)) {
            hashes.add(sourceHash);
            continue;
        }
        const lookalike = findLookalike(await perceptualHashOf(image), assets);
        if (lookalike) hashes.add(lookalike.hash);
    }
    return hashes;
}

export async function findArtUsage(cards, assets) {
    const indexed = assets.filter(asset => asset.hash);
    const knownHashes = new Set(indexed.map(asset => asset.hash));
    const usage = new Map();
    for (const card of cards)
        addCard(usage, await libraryImagesOf(card, indexed, knownHashes));
    return usage;
}
