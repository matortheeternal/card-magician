import * as fuzzySort from 'fuzzysort';
import { normalizeTagStyle } from '../game/tagStyles.js';
import { artLibrary } from './ArtLibrary.js';
import { artTagManager } from './artTagManager.js';
import { artTagGroupIds, defaultArtTags } from './defaultArtTags.js';
import { normalizeTag } from './artTags.js';

function getArtTags() {
    const tags = new Map();
    for (const tag of defaultArtTags) tags.set(tag.text, tag);
    for (const tag of artTagManager.collection) tags.set(tag.text, tag);
    for (const [text] of artLibrary.tagCounts)
        if (!tags.has(text)) tags.set(text, { text });
    return [...tags.values()];
}

function groupArtTags() {
    const groups = new Map(artTagGroupIds.map(id => [id, []]));
    for (const tag of getArtTags()) groups.get(tag.group ?? 'other').push(tag.text);
    return [...groups].map(([id, tags]) => ({ id, tags }));
}

function findArtTag(text) {
    return artTagManager.find(text) ?? defaultArtTags.find(tag => tag.text === text);
}

export const artTagPool = {
    manager: artTagManager,

    get tags() {
        return getArtTags();
    },

    get groups() {
        return groupArtTags();
    },

    normalize: normalizeTag,

    style(text) {
        return normalizeTagStyle(findArtTag(text)?.variant);
    },

    remember(text) {
        if (findArtTag(text)) return;
        artTagManager.create(text);
        changed(artTagManager, 'tags');
    },

    search(value, limit = 8) {
        if (!value.trim().length) return [];
        return fuzzySort.go(value, getArtTags(), { key: 'text', limit }).map(r => r.obj);
    }
};
