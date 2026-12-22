import LibraryRoot from './LibraryRoot.js';

describe('Art library root', () => {
    it('ignores files and everything inside ignored folders', () => {
        const root = new LibraryRoot({ path: '/art' });
        root.ignore('refs');
        root.ignore('old/elf.jpg');
        expect(root.isIgnored('refs/a.png')).toBeTrue();
        expect(root.isIgnored('old/elf.jpg')).toBeTrue();
        expect(root.isIgnored('references/a.png')).toBeFalse();
        expect(root.isIgnored('old/elf.jpg.png')).toBeFalse();
    });

    it('detects folders that are the same as, inside, or around it', () => {
        const root = new LibraryRoot({ path: '/home/user/Art/' });
        expect(root.overlaps('/home/user/Art')).toBeTrue();
        expect(root.overlaps('/home/user/Art/Elves')).toBeTrue();
        expect(root.overlaps('/home/user')).toBeTrue();
        expect(root.overlaps('/home/user/Artwork')).toBeFalse();
        const windowsRoot = new LibraryRoot({ path: 'C:\\Art' });
        expect(windowsRoot.overlaps('C:\\Art\\Elves')).toBeTrue();
    });

    it('names itself after its folder and encodes file URLs', () => {
        const root = new LibraryRoot({ id: 'r1', path: '/home/user/My Art/' });
        expect(root.name).toBe('My Art');
        expect(root.fileUrl('Elves/forest elf#1.jpg'))
            .toBe('/art-root-r1/Elves/forest%20elf%231.jpg');
    });

    it('saves its conversion policy only when it has one', () => {
        const policy = { targetWidth: 2000, targetHeight: 0, format: 'webp',
            quality: 85 };
        const root = new LibraryRoot({ path: '/art', policy });
        expect(root.save().policy).toEqual(policy);
        expect(Object.hasOwn(new LibraryRoot({ path: '/art' }).save(), 'policy'))
            .toBeFalse();
    });
});
