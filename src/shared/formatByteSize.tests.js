import { formatByteSize } from './formatByteSize.js';

describe('formatByteSize', () => {
    it('formats sizes in the largest whole unit', () => {
        expect(formatByteSize(0)).toBe('0 B');
        expect(formatByteSize(512)).toBe('512 B');
        expect(formatByteSize(1536)).toBe('1.5 KB');
        expect(formatByteSize(64 * 1024 * 1024)).toBe('64.0 MB');
        expect(formatByteSize(3 * 1024 ** 3)).toBe('3.0 GB');
    });
});
