import { manageCollection } from '../../shared/storageUtils.js';
import { libraryFolderSegments } from './libraryStore.js';

export const artTagManager = manageCollection({
    path: () => [...libraryFolderSegments(), 'tags.yml'],
    matches: (tag, text) => tag.text === text,
    create: text => ({ text })
});
