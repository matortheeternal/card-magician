import { rememberTag, searchTags, tagManager, tagStyle } from './tagManager.js';

function normalizeCardTag(text) {
    return text.trim().toLowerCase().replaceAll(' ', '-');
}

export const cardTagPool = {
    manager: tagManager,
    normalize: normalizeCardTag,
    style: tagStyle,
    remember: rememberTag,
    search: searchTags
};
