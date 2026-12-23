import PrimaryRoots from './PrimaryRoots.js';

const elves = { id: 'elves' };
const dragons = { id: 'dragons' };
const forest = { filePath: '/sets/forest.cmproj' };
const mountain = { filePath: '/sets/mountain.cmproj' };

describe('Primary art folders', () => {
    it('keeps one primary folder per project', () => {
        const primary = new PrimaryRoots();
        primary.toggle(forest, elves);
        primary.toggle(mountain, elves);
        primary.toggle(forest, dragons);
        expect(primary.isPrimary(forest, dragons)).toBeTrue();
        expect(primary.isPrimary(forest, elves)).toBeFalse();
        expect(primary.isPrimary(mountain, elves)).toBeTrue();
    });

    it('clears the primary folder when it is toggled again', () => {
        const primary = new PrimaryRoots();
        primary.toggle(forest, elves);
        primary.toggle(forest, elves);
        expect(primary.isPrimary(forest, elves)).toBeFalse();
    });

    it('forgets a removed folder in every project', () => {
        const primary = new PrimaryRoots();
        primary.toggle(forest, elves);
        primary.toggle(mountain, dragons);
        primary.forget(elves);
        expect(primary.save()).toEqual({ [mountain.filePath]: 'dragons' });
    });

    it('restores what it saved', () => {
        const primary = new PrimaryRoots();
        primary.toggle(forest, elves);
        const restored = new PrimaryRoots(primary.save());
        expect(restored.isPrimary(forest, elves)).toBeTrue();
    });
});
