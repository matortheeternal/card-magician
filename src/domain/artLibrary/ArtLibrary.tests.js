import ArtAsset from './ArtAsset.js';
import { ArtLibrary } from './ArtLibrary.js';
import LibraryRoot from './LibraryRoot.js';

const project = { filePath: '/sets/forest.cmproj' };

function createLibrary() {
    const library = new ArtLibrary();
    library.save = () => {};
    library.roots = ['elves', 'dragons'].map(id => {
        return new LibraryRoot({ id, path: `/art/${id}` });
    });
    library.addAssets(library.roots.map(({ id }) => {
        return new ArtAsset({ rootId: id, path: `${id}.png`, tags: [id] });
    }));
    return library;
}

describe('Art library primary folder', () => {
    it('gives a project every image until it has a primary folder', () => {
        const library = createLibrary();
        const [elves] = library.roots;
        expect(library.assetsFor(project)).toEqual(library.assets);
        library.togglePrimaryRoot(project, elves);
        expect(library.assetsFor(project)).toEqual(library.assetsOf(elves));
        expect(library.assetsFor({ filePath: '/other.cmproj' })).toEqual(library.assets);
    });

    it('keeps tags from every folder in the shared tag counts', () => {
        const library = createLibrary();
        library.togglePrimaryRoot(project, library.roots[0]);
        expect(library.tagCounts).toEqual([['dragons', 1], ['elves', 1]]);
    });
});
