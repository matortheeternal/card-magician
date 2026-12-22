import { claimFreePath, numberedPath } from './freePaths.js';

describe('Free art library paths', () => {
    it('numbers paths before their extension', () => {
        expect(numberedPath('Elves/elf.jpg', 1)).toBe('Elves/elf.jpg');
        expect(numberedPath('Elves/elf.jpg', 2)).toBe('Elves/elf (2).jpg');
        expect(numberedPath('Elves.v2/README', 3)).toBe('Elves.v2/README (3)');
        expect(numberedPath('.hidden', 2)).toBe('.hidden (2)');
    });

    it('claims the first path no other file uses, ignoring case', () => {
        const taken = new Set(['elves/elf.jpg']);
        expect(claimFreePath('Elves/Elf.jpg', taken)).toBe('Elves/Elf (2).jpg');
        expect(claimFreePath('Elves/elf.jpg', taken)).toBe('Elves/elf (3).jpg');
        expect(claimFreePath('Elves/other.jpg', taken)).toBe('Elves/other.jpg');
    });
});
